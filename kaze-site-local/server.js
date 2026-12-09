const http = require("http");
const fs = require("fs");
const path = require("path");

// Load local environment variables from .env if present
try {
  const envPath = path.join(__dirname, ".env");
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, "utf8");
    envContent.split(/\r?\n/).forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith("#")) {
        const [key, ...valueParts] = trimmed.split("=");
        if (key && valueParts.length > 0) {
          process.env[key.trim()] = valueParts.join("=").trim();
        }
      }
    });
    console.log("Local .env file loaded successfully");
  }
} catch (e) {
  console.error("Failed to load local .env file:", e);
}

const root = __dirname;
const port = Number(process.env.PORT || 4177);

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".ogv": "video/ogg",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json"
};

// --- Seguridad: límites y utilidades ---------------------------------------
const MAX_BODY_BYTES = 15 * 1024 * 1024;       // 15 MB (incluye la imagen base64 del mockup)
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;   // ventana de 10 minutos
const RATE_LIMIT_MAX = 5;                      // máx. 5 cotizaciones por IP por ventana
const DEFAULT_NOTIFICATION_EMAIL = "calvin316@boxesmedia360.com";

// Caché del navegador: fotos, videos y modelos 3D se guardan 7 días;
// HTML, JS y CSS se revalidan siempre para que los cambios se vean al publicar.
const LONG_CACHE_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg", ".ico", ".mp4", ".webm", ".ogv", ".mp3", ".wav", ".glb", ".gltf", ".woff2"]);
function cacheControlFor(ext) {
  return LONG_CACHE_EXTS.has(ext) ? "public, max-age=604800" : "no-cache";
}

// Archivos del servidor que nunca deben servirse como estáticos
const BLOCKED_FILES = new Set(["server.js", "package.json", "package-lock.json"]);

// Manifiestos de npm: bloqueados en cualquier carpeta
const BLOCKED_FILES_ANYWHERE = new Set(["package.json", "package-lock.json"]);
// Código fuente y source maps: nunca se sirven (el sitio solo publica archivos compilados)
const BLOCKED_EXTENSIONS = new Set([".ts", ".tsx", ".map"]);

const quoteHits = new Map(); // ip -> [timestamps]

// Detrás del proxy de Railway la IP real llega en X-Real-IP / X-Forwarded-For.
// Se usa la última entrada de X-Forwarded-For (la que agrega el proxy), no la primera,
// porque la primera la puede inventar el cliente.
function getClientIp(req) {
  const realIp = req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) return realIp.trim();
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    const parts = fwd.split(",").map(p => p.trim()).filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }
  return req.socket.remoteAddress || "unknown";
}

function isRateLimited(ip) {
  const now = Date.now();
  const recent = (quoteHits.get(ip) || []).filter(t => now - t < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX) {
    quoteHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  quoteHits.set(ip, recent);
  return false;
}

// Limpieza periódica para que el mapa no crezca sin control
setInterval(() => {
  const now = Date.now();
  for (const [ip, times] of quoteHits) {
    const recent = times.filter(t => now - t < RATE_LIMIT_WINDOW_MS);
    if (recent.length === 0) quoteHits.delete(ip); else quoteHits.set(ip, recent);
  }
}, RATE_LIMIT_WINDOW_MS).unref();

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Devuelve una copia del formulario con todos los textos escapados y recortados
function sanitizeForm(data) {
  const clean = {};
  for (const [key, value] of Object.entries(data || {})) {
    if (key === "mockupImage") continue;
    if (Array.isArray(value)) {
      clean[key] = value.slice(0, 20).map(v => escapeHtml(String(v).slice(0, 200)));
    } else if (value !== null && value !== undefined && typeof value !== "object") {
      clean[key] = escapeHtml(String(value).slice(0, 5000));
    }
  }
  return clean;
}

function sendJson(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...extraHeaders });
  res.end(JSON.stringify(payload));
}

// --- Generación de imágenes con OpenAI (WrapStudio) -------------------------
// La clave vive solo en el servidor (variable OPENAI_API_KEY en Railway).
// Límites para cuidar la factura: por IP y un tope diario global.
const AI_MAX_PROMPT = 1000;
const AI_IP_WINDOW_MS = 60 * 60 * 1000;                                   // 1 hora
const AI_IP_MAX = Number(process.env.AI_IMAGES_PER_IP_HOUR || 6);       // por IP por hora
const AI_DAILY_MAX = Number(process.env.AI_IMAGES_PER_DAY || 60);       // total por día
const aiHits = new Map(); // ip -> [timestamps]
let aiDay = { date: "", count: 0 };

function aiLimitReason(ip) {
  const today = new Date().toISOString().slice(0, 10);
  if (aiDay.date !== today) aiDay = { date: today, count: 0 };
  if (aiDay.count >= AI_DAILY_MAX) return "Se alcanzó el límite diario de imágenes con IA. Intenta mañana.";
  const now = Date.now();
  const recent = (aiHits.get(ip) || []).filter(t => now - t < AI_IP_WINDOW_MS);
  if (recent.length >= AI_IP_MAX) {
    aiHits.set(ip, recent);
    return "Has generado muchas imágenes seguidas. Intenta de nuevo en un rato.";
  }
  recent.push(now);
  aiHits.set(ip, recent);
  aiDay.count++;
  return null;
}

setInterval(() => {
  const now = Date.now();
  for (const [ip, times] of aiHits) {
    const recent = times.filter(t => now - t < AI_IP_WINDOW_MS);
    if (recent.length === 0) aiHits.delete(ip); else aiHits.set(ip, recent);
  }
}, AI_IP_WINDOW_MS).unref();

function readJsonBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let received = 0;
    req.on("data", chunk => {
      received += chunk.length;
      if (received > maxBytes) { reject(Object.assign(new Error("too large"), { status: 413 })); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("not an object");
        resolve(data);
      } catch (e) { reject(Object.assign(new Error("bad json"), { status: 400 })); }
    });
    req.on("error", reject);
  });
}

async function handleGenerateImage(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { success: false, error: "Método no permitido" }, { "Allow": "POST" });
    return;
  }
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    sendJson(res, 503, { success: false, error: "La generación con IA no está disponible por ahora." });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req, 16 * 1024);
  } catch (e) {
    sendJson(res, e.status || 400, { success: false, error: e.status === 413 ? "La solicitud es demasiado grande." : "Datos inválidos." });
    return;
  }
  const prompt = typeof body.prompt === "string" ? body.prompt.trim().slice(0, AI_MAX_PROMPT) : "";
  if (!prompt) {
    sendJson(res, 400, { success: false, error: "Escribe una descripción para la imagen." });
    return;
  }

  const limited = aiLimitReason(getClientIp(req));
  if (limited) {
    sendJson(res, 429, { success: false, error: limited });
    return;
  }

  const model = process.env.OPENAI_IMAGE_MODEL || "gpt-image-1";
  const isGptImage = model.startsWith("gpt-image");
  const payload = {
    model,
    prompt: `Gráfico para rotulación (wrap) de vehículo o estampado, colores vivos, alta resolución: ${prompt}`,
    n: 1,
    size: "1024x1024",
    ...(isGptImage
      ? { quality: process.env.OPENAI_IMAGE_QUALITY || "medium", background: "transparent", output_format: "png" }
      : { response_format: "b64_json" })
  };

  try {
    const r = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(120000)
    });
    const data = await r.json().catch(() => ({}));
    const b64 = data && data.data && data.data[0] && data.data[0].b64_json;
    if (!r.ok || !b64) {
      const code = data && data.error && data.error.code;
      console.error("OpenAI image error:", r.status, data && data.error && data.error.message);
      const msg = code === "moderation_blocked" || code === "content_policy_violation"
        ? "Esa descripción no está permitida. Prueba con otra."
        : "No se pudo generar la imagen. Intenta de nuevo.";
      sendJson(res, 502, { success: false, error: msg });
      return;
    }
    sendJson(res, 200, { success: true, image: `data:image/png;base64,${b64}` });
  } catch (err) {
    console.error("OpenAI image request failed:", err && err.message);
    sendJson(res, 502, { success: false, error: "No se pudo generar la imagen. Intenta de nuevo." });
  }
}

http.createServer((req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent(req.url.split("?")[0]);
  } catch (e) {
    // URL mal codificada (p. ej. "/%E0%A4%A"): antes tumbaba el servidor
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Bad request");
    return;
  }

  if (urlPath === "/api/generate-image") {
    handleGenerateImage(req, res);
    return;
  }

  // Handle Quote submissions
  if (urlPath === "/api/quote") {
    if (req.method !== "POST") {
      sendJson(res, 405, { success: false, error: "Método no permitido" }, { "Allow": "POST" });
      return;
    }

    const ip = getClientIp(req);
    if (isRateLimited(ip)) {
      sendJson(res, 429, { success: false, error: "Demasiadas solicitudes. Intenta de nuevo en unos minutos." });
      return;
    }

    const declaredLength = Number(req.headers["content-length"] || 0);
    if (declaredLength > MAX_BODY_BYTES) {
      sendJson(res, 413, { success: false, error: "La solicitud es demasiado grande." });
      req.resume();
      return;
    }

    const chunks = [];
    let received = 0;
    let aborted = false;
    req.on("data", chunk => {
      if (aborted) return;
      received += chunk.length;
      if (received > MAX_BODY_BYTES) {
        aborted = true;
        sendJson(res, 413, { success: false, error: "La solicitud es demasiado grande." });
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", async () => {
      if (aborted) return;

      let formData;
      try {
        formData = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        if (!formData || typeof formData !== "object" || Array.isArray(formData)) throw new Error("not an object");
      } catch (e) {
        sendJson(res, 400, { success: false, error: "Datos inválidos." });
        return;
      }

      try {
        const safe = sanitizeForm(formData);
        console.log("Received Quote Request:", {
          ...safe,
          mockupImage: formData.mockupImage ? "[Base64 PNG Image]" : undefined
        });

        const toEmail = process.env.NOTIFICATION_EMAIL || DEFAULT_NOTIFICATION_EMAIL;
        const apiKey = process.env.RESEND_API_KEY;

        let responseDetail = "Simulated quote reception in development mode.";

        if (apiKey) {
          const servicesHtml = Array.isArray(safe.servicio) 
            ? safe.servicio.map(s => `<span style="background: rgba(204, 255, 0, 0.1); border: 1px solid rgba(204, 255, 0, 0.3); color: #ccff00; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; margin-right: 4px; display: inline-block; text-transform: uppercase;">${s}</span>`).join("")
            : `<span style="background: rgba(204, 255, 0, 0.1); border: 1px solid rgba(204, 255, 0, 0.3); color: #ccff00; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; display: inline-block; text-transform: uppercase;">${safe.servicio || 'Otro'}</span>`;

          let imgTag = "";
          const attachments = [];
          
          if (typeof formData.mockupImage === "string" && formData.mockupImage.startsWith("data:image/")) {
            imgTag = `
              <div style="background-color: #18181b; border-radius: 12px; padding: 20px; border: 1px solid #27272a; margin-bottom: 16px;">
                <h3 style="color: #ffffff; font-size: 14px; margin-top: 0; margin-bottom: 16px; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #27272a; padding-bottom: 8px;">Diseño Adjunto</h3>
                <div style="border: 1px solid #27272a; border-radius: 8px; background: #09090b; padding: 10px; text-align: center;">
                  <img src="cid:mockup-image" style="max-width: 100%; height: auto; border-radius: 6px;" alt="Diseño Adjunto" />
                  <p style="color: #a1a1aa; font-size: 11px; margin: 8px 0 0 0;">kaze-diseño.png (adjuntado al correo)</p>
                </div>
              </div>
            `;
            const base64Data = formData.mockupImage.split(";base64,").pop();
            attachments.push({
              filename: "kaze-diseño.png",
              content: base64Data,
              content_id: "mockup-image",
              disposition: "inline"
            });
          }

          const htmlContent = `
            <div style="background-color: #0d0d11; padding: 30px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #e4e4e7; max-width: 600px; margin: 0 auto; border-radius: 16px; border: 1px solid #27272a; border-top: 4px solid #ccff00;">
              <div style="text-align: center; margin-bottom: 24px;">
                <span style="font-size: 24px; font-weight: 800; color: #ffffff; letter-spacing: -0.02em;">KAZE <span style="color: #ccff00;">DESIGNS</span></span>
                <p style="color: #a1a1aa; font-size: 13px; margin: 4px 0 0 0;">Nueva solicitud de cotización recibida</p>
              </div>
              
              <div style="background-color: #18181b; border-radius: 12px; padding: 20px; border: 1px solid #27272a; margin-bottom: 24px;">
                <h3 style="color: #ffffff; font-size: 14px; margin-top: 0; margin-bottom: 16px; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #27272a; padding-bottom: 8px;">Información del Cliente</h3>
                <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                  <tr>
                    <td style="padding: 6px 0; color: #a1a1aa; width: 140px; font-weight: 500;">Nombre:</td>
                    <td style="padding: 6px 0; color: #ffffff; font-weight: 600;">${safe.name || 'No proporcionado'}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #a1a1aa;">Email:</td>
                    <td style="padding: 6px 0; color: #ccff00; font-weight: 600;"><a href="mailto:${safe.email}" style="color: #ccff00; text-decoration: none;">${safe.email || 'No proporcionado'}</a></td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #a1a1aa;">Teléfono / WhatsApp:</td>
                    <td style="padding: 6px 0; color: #ffffff; font-weight: 600;">${safe.phone || 'No proporcionado'}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #a1a1aa;">Preferencia de Contacto:</td>
                    <td style="padding: 6px 0;"><span style="background-color: #27272a; color: #ffffff; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: bold;">${safe.contactPref || 'No especificada'}</span></td>
                  </tr>
                </table>
              </div>

              <div style="background-color: #18181b; border-radius: 12px; padding: 20px; border: 1px solid #27272a; margin-bottom: 24px;">
                <h3 style="color: #ffffff; font-size: 14px; margin-top: 0; margin-bottom: 16px; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #27272a; padding-bottom: 8px;">Detalles del Proyecto</h3>
                <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 16px;">
                  <tr>
                    <td style="padding: 6px 0; color: #a1a1aa; width: 140px; font-weight: 500;">Servicios:</td>
                    <td style="padding: 6px 0;">${servicesHtml}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #a1a1aa;">Piezas solicitadas:</td>
                    <td style="padding: 6px 0; color: #ffffff; font-weight: 600;">${safe.pieces || 'No especificada'}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #a1a1aa;">Estado del Logo:</td>
                    <td style="padding: 6px 0; color: #ffffff; font-weight: 600;">${safe.logoStatus || 'No especificado'}</td>
                  </tr>
                </table>
                
                <p style="color: #a1a1aa; font-size: 13px; font-weight: 500; margin-bottom: 8px; margin-top: 0;">Descripción de la Idea:</p>
                <div style="background: #09090b; padding: 12px 15px; border-left: 3px solid #ccff00; border-radius: 0 8px 8px 0; font-size: 13px; color: #e4e4e7; line-height: 1.5; border: 1px solid #27272a;">
                  ${(safe.idea || '').replace(/\n/g, '<br>') || 'Sin descripción'}
                </div>
              </div>

              ${imgTag}
              
              <div style="text-align: center; font-size: 11px; color: #71717a; margin-top: 30px; border-top: 1px solid #27272a; padding-top: 15px;">
                Mensaje automático enviado desde el cotizador web de KAZE Designs.
              </div>
            </div>
          `;

          const resendResponse = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${apiKey}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              from: "KAZE Web <onboarding@resend.dev>",
              to: [toEmail],
              subject: `Nueva Cotización: ${String(formData.name || 'Sin nombre').replace(/[\r\n]+/g, ' ').slice(0, 100)}`,
              html: htmlContent,
              attachments: attachments.length > 0 ? attachments : undefined
            })
          });

          if (resendResponse.ok) {
            responseDetail = "Email sent successfully via Resend.";
          } else {
            const errBody = await resendResponse.text();
            console.error("Error from Resend API:", errBody);
            throw new Error(`Resend error: ${errBody}`);
          }
        } else {
          console.log(`[DEV MODE] Email to ${toEmail} simulated with payload:`, {
            ...safe,
            mockupImage: formData.mockupImage ? "[Base64 PNG Image]" : undefined
          });
        }

        sendJson(res, 200, { success: true, message: responseDetail });
      } catch (err) {
        // El detalle queda en los logs del servidor; al cliente solo un mensaje genérico
        console.error("Error handling quote:", err);
        sendJson(res, 500, { success: false, error: "Error interno del servidor" });
      }
    });
    return;
  }

  // Bloquear archivos/carpetas ocultos (.env, .git, .railwayignore...) y archivos del servidor
  const segments = urlPath.split(/[/\\]+/).filter(Boolean);
  const isRootLevelServerFile = segments.length === 1 && BLOCKED_FILES.has(segments[0].toLowerCase());
  const lastSegment = (segments[segments.length - 1] || "").toLowerCase();
  const isBlockedAnywhere = BLOCKED_FILES_ANYWHERE.has(lastSegment) || BLOCKED_EXTENSIONS.has(path.extname(lastSegment));
  if (segments.some(seg => seg.startsWith(".")) || isRootLevelServerFile || isBlockedAnywhere || urlPath.includes("\0")) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }

  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, "");
  const isRoot = safePath === "/" || safePath === "\\" || safePath === "";
  const filePath = path.join(root, isRoot ? "index.html" : safePath);

  fs.stat(filePath, (err, stats) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    let finalPath = filePath;
    let finalStats = stats;

    if (stats.isDirectory()) {
      if (!urlPath.endsWith("/")) {
        res.writeHead(301, { "Location": urlPath + "/" });
        res.end();
        return;
      }
      finalPath = path.join(filePath, "index.html");
      try {
        finalStats = fs.statSync(finalPath);
        if (!finalStats.isFile()) {
          throw new Error("Not a file");
        }
      } catch (e) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not found");
        return;
      }
    }

    const ext = path.extname(finalPath).toLowerCase();
    const contentType = types[ext] || "application/octet-stream";
    const fileSize = finalStats.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

      if (start >= fileSize || end >= fileSize || start > end) {
        res.writeHead(416, {
          "Content-Range": `bytes */${fileSize}`,
          "Content-Type": "text/plain; charset=utf-8"
        });
        res.end("Requested range not satisfiable");
        return;
      }

      const chunksize = (end - start) + 1;
      const file = fs.createReadStream(finalPath, { start, end });
      const head = {
        "Content-Range": `bytes ${start}-${end}/${fileSize}`,
        "Accept-Ranges": "bytes",
        "Content-Length": chunksize,
        "Content-Type": contentType,
        "Cache-Control": cacheControlFor(ext)
      };

      res.writeHead(206, head);
      file.pipe(res);
    } else {
      const head = {
        "Content-Length": fileSize,
        "Content-Type": contentType,
        "Accept-Ranges": "bytes",
        "Cache-Control": cacheControlFor(ext)
      };
      res.writeHead(200, head);
      fs.createReadStream(finalPath).pipe(res);
    }
  });
}).listen(port, "0.0.0.0", () => {
  console.log(`KAZE site running at http://0.0.0.0:${port}/`);
});
