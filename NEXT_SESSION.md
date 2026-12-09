# NEXT_SESSION.md - Próxima Sesión Kaze

## Inicio Rápido (Nueva Terminal o Computadora)
Si vas a continuar el desarrollo desde otro terminal físico usando la misma cuenta:

1. **Clonar y Acceder:**
   ```bash
   git clone https://github.com/calvin316byBoxesMedia360/kaze-site.git
   cd kaze-site
   ```
2. **Instalar dependencias:**
   ```bash
   npm install
   cd kaze-studio
   npm install
   cd ..
   cd wrapstudio-mockup
   npm install
   cd ..
   ```
3. **Configurar Entorno Local:**
   Crea un archivo `.env` en la raíz (dentro de `kaze-site-local/` si aplica o cárgalo en tu terminal):
   ```text
   RESEND_API_KEY=tu_api_key_de_resend
   OPENAI_API_KEY=tu_api_key_de_openai   # botón "Generar con IA" de WrapStudio (opcional)
   NOTIFICATION_EMAIL=calvin316@boxesmedia360.com
   ```
4. **Levantar Servidores:**
   * Para probar el sitio estático y la API localmente:
     ```powershell
     $env:PORT="4178"
     node kaze-site-local/server.js
     ```
     Abre: [http://localhost:4178/](http://localhost:4178/), [http://localhost:4178/wrapstudio/](http://localhost:4178/wrapstudio/) (Estudio 3D, enlazado en el menú) y [http://localhost:4178/studio/](http://localhost:4178/studio/) (Kaze Studio 2D, retirado del menú).
   * Para editar y previsualizar Kaze Studio en tiempo real:
     ```bash
     cd kaze-studio
     npm run dev
     ```

---

## Contexto del Proyecto
* **Producción:** Todo se compila y aloja en **Railway**: [https://kazedesignswtv1-production.up.railway.app](https://kazedesignswtv1-production.up.railway.app).
* **Integración Continua:** El servicio está vinculado al repositorio de GitHub. Cualquier `git push origin main` compilará y desplegará en minutos.
* **Kaze Studio:** La herramienta interactiva React se compila hacia `kaze-site-local/studio/` con `npm run build` en la carpeta `kaze-studio/`.
* **WrapStudio:** El estudio 3D se compila hacia `kaze-site-local/wrapstudio/` con `npm run build` en la carpeta `wrapstudio-mockup/`.
* **Correo:** Las cotizaciones se envían a `calvin316@boxesmedia360.com` (titular de la cuenta de Resend; requerido mientras el remitente sea el de Sandbox). Para usar `kazecustomdesign@yahoo.com` primero hay que verificar un dominio en Resend.

---

## Cómo Agregar Fotos al Portafolio
1. Copia las fotos originales a `portafolio-originales/` (en la raíz de `kaze-site`).
2. En PowerShell, dentro de `kaze-site`: `python tools/optimizar_portafolio.py` (requiere `python -m pip install pillow`).
3. Pega las líneas que imprime en `kaze-site-local/assets/portfolio/portfolio.js` y ajusta categoría y textos ES/EN.
4. Revisa en local y sube los cambios en una rama + PR (un merge a `main` publica en Railway).

---

## Siguientes Pasos Sugeridos
1. **Verificación de Resend en Producción:** Asegurarse de que la variable de entorno `RESEND_API_KEY` esté configurada correctamente en el panel de Railway para que los correos reales se envíen desde producción.
2. **IA de WrapStudio (OpenAI):** El botón de IA del editor de autos llama a `POST /api/generate-image` en `server.js`; la clave **solo** vive en el servidor. Variables en Railway: `OPENAI_API_KEY` (obligatoria para activarlo), `OPENAI_IMAGE_MODEL` (por defecto `gpt-image-1`), `OPENAI_IMAGE_QUALITY` (por defecto `medium`), `AI_IMAGES_PER_IP_HOUR` (6) y `AI_IMAGES_PER_DAY` (60, tope global para cuidar la factura). Sin clave, el botón responde "no disponible".
3. **Roadmap v2.0 (Next.js):** El código inicial de Next.js está en la carpeta `kaze-web/` para futuras migraciones de la landing page estática hacia una aplicación React server-side.
4. **Marketing y Contenido:** Agregar testimonios reales de clientes locales y fotos de trabajos de letreros instalados en Watsonville.
5. **Video de Presentación:** Generar una animación interactiva utilizando la acción **`genera presentacion remotion`** para mostrar la herramienta a nuevos usuarios.
