# MEMORY.md - Memoria Viva del Proyecto Kaze

## Propósito
Este archivo es la memoria operativa corta del proyecto. Debe leerse al inicio de cada nueva sesión antes de tocar código o documentos.

## Regla De Uso Para Cada Sesión
Al iniciar:
1. Leer `MEMORY.md`.
2. Leer `NEXT_SESSION.md`.
3. Ejecutar: `git status --short`.
4. No revertir cambios existentes no hechos por la sesión actual.

Al cerrar una iteración importante:
1. Actualizar `Último Checkpoint`.
2. Agregar entrada a `Historial De Iteraciones`.
3. Actualizar docs relacionados si aplica.
4. Hacer commit y push para registrar avances.

---

## Estado Actual Del Proyecto
* **Proyecto:** KAZE Custom Apparel & Signs / Kaze Designs.
* **Ubicación de Trabajo Activa:** `C:\Users\boxes\Documents\Kaze`.
* **Git Remote:** `https://github.com/calvin316byBoxesMedia360/kaze-site.git` (rama `main`).
* **Deploy Activo (Railway):** [https://kazedesignswtv1-production.up.railway.app](https://kazedesignswtv1-production.up.railway.app)
* **Kaze Studio Activo:** [https://kazedesignswtv1-production.up.railway.app/studio/](https://kazedesignswtv1-production.up.railway.app/studio/)
* **Dirección Local de Trabajo:** `http://127.0.0.1:4178/`.
* **Correo de Recepción de Formularios:** `calvin316@boxesmedia360.com` (correo registrado en la cuenta de Resend para pruebas en Sandbox)

---

## Módulos Principales
* `kaze-site-local/`: Directorio que Railway sirve en producción.
  * `index.html`: Landing page principal, con el botón de "Diseña tu Prenda" alineado junto a "Cotizar".
  * `server.js`: Backend en Node.js nativo (módulo `http`, sin Express) que sirve archivos estáticos y las SPAs (`/studio/`, `/wrapstudio/`) y envía correos llamando a la API de Resend con `fetch`.
  * `studio/`: Compilación optimizada en producción de Kaze Studio (el personalizador interactivo React).
  * `assets/mockups/`: Carpeta de imágenes base premium recortadas y procesadas por IA para la herramienta de diseño.
  * `wrapstudio/`: Compilación de producción de WrapStudio (estudio 3D de prendas y rotulación de autos). Es la herramienta enlazada desde el menú principal.
* `kaze-studio/`: Aplicación SPA interactiva de diseño de mockups 2D (React 19 + Vite 6 + TypeScript). Retirada del menú principal; se conserva en `/studio/`.
* `wrapstudio-mockup/`: Código fuente de WrapStudio (React + Vite + TypeScript). Compila hacia `kaze-site-local/wrapstudio/`.
* `kaze-web/`: Estructura inicial en Next.js (reservada para futuras iteraciones v2.0).

---

## Último Checkpoint
Fecha local: 3 de Junio de 2026

**Resumen:**
1. **Diseño Sandwich Responsivo**: Implementación de una estructura fluida y fija para dispositivos móviles (Sandwich layout), bloqueando el scroll de la página principal para evitar conflictos con el arrastre y rotación del modelo 3D/2D, permitiendo desplazamiento independiente del panel de herramientas inferior.
2. **Acciones Sticky e Iconografía Móvil**: Ocultamiento de la barra de botones del header en móvil para evitar amontonamiento. Redistribución de las acciones: "Proyectos" y "Guardar" en la barra de herramientas del panel lateral y creación de un footer sticky fijo a la base inferior con los botones "Cotizar con este Diseño" y "Descargar PNG" para mejor usabilidad con el pulgar.
3. **Escala y Zoom Automático**: Programación de una inicialización responsiva en el visor de rotulación de autos para arrancar con un zoom adaptativo del 40% en pantallas móviles, asegurando que el vehículo quepa entero y no se corte.
4. **Ocultamiento de PiP 3D y Scroll en Dieline**: Desactivación del visor flotante 3D (PiP) en el editor de planos 2D para móviles, y flexibilización de los contenedores SVG para alinearse verticalmente de forma scrollable.

---

## Decisiones Vigentes
* La única fuente activa de trabajo es `C:\Users\boxes\Documents\Kaze`. La carpeta en descargas es solo de respaldo.
* Toda nueva modificación debe ser commiteada y pusheada a la rama `main` de GitHub para actualizar producción en Railway.
* El destinatario de cotizaciones por defecto del backend es `calvin316@boxesmedia360.com` (titular de la cuenta de Resend, requerido en Sandbox), configurable por variable de entorno (`NOTIFICATION_EMAIL`). Cambiar a `kazecustomdesign@yahoo.com` requiere verificar un dominio en Resend.
* Si se edita `kaze-studio`, se debe correr `npm run build` en su directorio para compilar la carpeta de producción en `/studio/` del servidor principal.
* Si se edita `wrapstudio-mockup`, se debe correr `npm run build` en su directorio para compilar la carpeta de producción en `/wrapstudio/` del servidor principal.

---

## Historial De Iteraciones

### 2026-12-09 - Portafolio, botón Inicio en WrapStudio y limpieza (rama `feat/portafolio-y-mejoras`)
- PR #1 (seguridad del servidor) fusionado a `main` con aprobación de Calvin.
- Nueva sección `#portafolio` en `kaze-site-local/index.html`: galería con filtros por categoría, "Ver más" y vista ampliada (flechas, teclado, deslizar en celular). Bilingüe ES/EN.
- Las fotos se definen en `kaze-site-local/assets/portfolio/portfolio.js`; se optimizan con `python tools/optimizar_portafolio.py` (originales en `portafolio-originales/`, ignorados por git). 18 fotos iniciales en WEBP (65–260 KB c/u, antes ~2 MB PNG).
- WrapStudio: botón "Inicio" (vuelve a `/`) en las vistas Camiseta 3D y Rotulación de Auto.
- Kaze Studio: Tailwind compilado localmente (antes por CDN, no apto para producción).
- Quitadas las etiquetas de trabajo `[IMG-xx]`/`[VID-xx]` visibles en producción y la traducción sin uso `nav-editor`; corregidos textos en español con "and"/"or"; los modales de servicios ahora respetan el idioma elegido.
- `server.js`: tipos `.webp/.avif/.gif/.ico/.woff2` y caché del navegador (7 días fotos/videos/3D; HTML/JS/CSS siempre revalidados).
- Pendiente detectado: `kaze-site-local/wrapstudio/wrapstudio-pro/` publica el código fuente de un prototipo (viene de `wrapstudio-mockup/public/wrapstudio-pro`).

### 2026-12-09 - Seguridad del servidor y corrección de documentación (rama `fix/server-security-y-docs`)
* **Archivos protegidos**: `server.js` ya no sirve archivos ni carpetas ocultos (`.env`, `.git`, `.railwayignore`) ni `server.js` / `package.json`.
* **Estabilidad**: Una URL mal codificada (p. ej. `/%E0%A4%A`) responde `400`; antes tumbaba el proceso.
* **Endpoint `/api/quote`**: Límite de 15 MB por solicitud, 5 cotizaciones por IP cada 10 minutos, `405` para métodos distintos de POST, `400` para JSON inválido y mensaje genérico en errores `500`.
* **Correo**: Los datos del formulario se escapan antes de insertarse en el HTML del correo; la imagen solo se adjunta si es un `data:image/...`. Destinatario por defecto unificado a `calvin316@boxesmedia360.com`.
* **Docs**: README, MEMORY, NEXT_SESSION e INFO ya describen el backend como Node nativo (sin Express) e incluyen WrapStudio.

### 2026-06-03 - v10.0: Responsividad Horizontal/Vertical, Interacción Táctil y Solución CORS
* **Estructura Split Landscape & Altura Dinámica**: Modo horizontal con paneles laterales izquierdo/derecho (`220px` de ancho con `pointer-events: auto`) y visor central libre para interactuar (`pointer-events: none` en el overlay del panel). Altura dinámica con `100dvh` para evitar cortes de botones bajo la barra dinámica de URL en vertical, reduciendo el viewport vertical a `38dvh`.
* **Tiradores Táctiles de Fácil Manipulación**: Ampliación de las zonas de contacto interactivas de los tiradores de redimensión (a `40px`) y rotación (a `44px` con icono SVG premium de flecha curvada) usando `touchAction: 'none'` para eliminar conflictos con los gestos de scroll nativos del navegador móvil. Selección táctil mejorada de decals pequeños imponiendo un tamaño de colisión mínimo de `0.08` unidades en 3D.
* **Resolución de Error CORS (Canvas Taint)**: Hospedaje local de la plantilla de auto sedan (`sedan_template.png`) y vector de contornos (`sedan_contours.png`) en el directorio público. Esto elimina la contaminación de origen cruzado (CORS) del canvas y soluciona de forma definitiva el error `SecurityError` al exportar imágenes base64 para cotizaciones en teléfonos móviles.
* **Editor 2D Dieline Limpio**: Ocultamiento de la miniatura 3D PiP en móvil para liberar el área interactiva y re-posicionamiento relativo del título de la dieline para evitar la compresión horizontal a 12px de ancho.

### 2026-06-03 - v9.0: Configuración de Resend, Plantilla Profesional y Reemplazo de Imágenes con Derechos de Autor
* **Resolución de Autenticación de Resend**: Se configuró la nueva API key de Resend en Railway y se actualizó el correo destinatario a `calvin316@boxesmedia360.com` (correo titular de la cuenta), solucionando el error 403 de bloqueo de destinatarios de Sandbox de Resend.
* **Imágenes Libres de Derechos de Autor**: Se sustituyeron los neones protegidos (NFL Raiders y 49ers) en `index.html` por rótulos genéricos diseñados por IA (`kaze neon sign.png` y `kaze designs neon sign.png`).
* **Plantilla de Correo Obsidian & Gold**: Se adaptó el cuerpo del correo en `server.js` a un formato premium y compatible con Gmail/Outlook mediante incrustación binaria con Content-ID (`cid:mockup-image`).
* **Reversión de Video del Hero**: Se revirtió el video de fondo del Hero a su estado original a solicitud del usuario.

### 2026-06-03 - v8.0: Formulario de Cotización Profesional y PNG Adjunto
* **Captura Silenciosa de Mockup**: Modificación de la función de exportación de canvas (en autos) y WebGL (en prendas 3D) para retornar la imagen base64 de manera asíncrona mediante callbacks, desactivando temporalmente los elementos guía y costuras de la previsualización.
* **CTAs Duales e Intuitivos**: Sustitución de los botones individuales de descarga por botones duales ("Cotizar con este Diseño (Adjuntar PNG)" en oro de la marca y "Descargar PNG" en glassmorphism) en el header de vehículos, pie de panel de autos y pie de panel de camisetas.
* **Componente de Cotización Profesional**: Creación de `QuoteModal.tsx` con un formulario intuitivo de 3 pasos (Servicios, Detalles del Proyecto, Datos de Contacto), adaptabilidad a variables CSS de temas/acentos del sitio principal, miniatura del diseño a la izquierda y microanimaciones de carga y confirmación de envío.
* **Backend con Adjunto Binario**: Actualización del endpoint `/api/quote` en `server.js` para embeber la miniatura del diseño en el cuerpo HTML del correo y estructurar un adjunto físico binario para la llamada de Resend, enviando el correo final a `kazecustomdesign@yahoo.com`.

### 2026-06-03 - v7.0: Simplificación de la Interfaz del Editor de Vehículos 2D
* **Limpieza de Barra Lateral**: Remoción de las pestañas ("Vehículo", "Capas", "Áreas", "IA Render") convirtiendo la barra lateral en un panel único, estático y limpio.
* **Reposicionamiento y Reset**: Colocación del cargador de auto personalizado al inicio del panel y adición de la función "Restaurar" para restablecer el coche sedan por defecto.
* **Depuración de Funciones Obsoletas**: Eliminación de opciones de ángulo de plantilla, fotorrealismo (sombras/reflejos/desaturación de chapa), lista de capas, dibujo de máscaras, y renderizado IA con Gemini.
* **Reducción de Controles**: Eliminación del pincel de la barra de herramientas flotante y depuración de estados sin usar para asegurar compilación estricta de TypeScript.

### 2026-06-03 - v6.0: Sincronización Estética, Refinamientos de Diseño e Integración de Producción
* **Sincronización Visual**: Se implementaron overrides de variables CSS para temas (Light/Paper, Dark/Industrial, Midnight) y acentos (Gold, Crimson, Neon) en `wrapstudio-mockup/src/index.css`. Se añadió un hook en `App.tsx` para sincronizar automáticamente el visor leyendo de `localStorage` en cada renderizado y mount.
* **Refinamientos del Panel**: Se convirtieron los colores oscuros inline estáticos de selects e inputs en `ControlPanel.tsx` a variables CSS, garantizando perfecta adaptabilidad y contraste en tema claro.
* **Hero y Video**: Se arregló el stacking context CSS en `index.html` (video en `z-index: 1`, overlay gradiente en `z-index: 2` y contenido de texto en `z-index: 3`), logrando que el video promocional se reproduzca en segundo plano en lugar de quedar oculto tras el fondo oscuro.
* **Eliminación de la herramienta 2D**: Se quitaron todos los elementos, botones de acción y llaves de traducción i18n al editor de camiseta 2D `/studio/` (en el navbar, hero, y sección de apparel).
* **Resaltado de Botones e Icono**: Se crearon las clases `.btn-highlight` y `.btn-highlight-outline` para destacar los botones principales de Estudio 3D y Cotización. Se reemplazó el icono outline del modo oscuro por SVGs sólidos de Lucide con transiciones de rotación al hacer clic.
* **Corrección de Carga en Producción**: Se implementó una redirección 301 para peticiones a directorios sin barra diagonal final en `server.js` (como `/wrapstudio` redirigiendo a `/wrapstudio/`), garantizando que el navegador resuelva correctamente la ruta `./assets/...` de los recursos dinámicos compilados.

### 2026-06-02 - v5.0: Integración Avanzada de wrapstudio-mockup y Mejoras 3D
* **Optimización de Rendimiento**: Se condicionó el cálculo del aspect ratio del texto en `App.tsx` para evitar que cree un canvas a 60fps durante pointer-move, y se simplificaron `DielineWorkspace.tsx` y `MockupViewer.tsx` para reutilizar el estado, logrando interacciones a 60fps fluidos.
* **Alineación de Mangas**: Se corrigió el desfase vertical (+0.10) y lateral (se pasó de `0.34` a `0.24` en X) para centrar los diseños y el área de seguridad en las mangas físicas de la camiseta. Se limitó el clamping y la escala máxima a `0.16` (tamaño real de la manga).
* **Escala en Patrones 2D**: Se multiplicó la escala visual de los decales en el patrón 2D por `1.8` (multiplicador `0.81`), logrando que la escala del diseño en las piezas 2D simule correctamente la proporción real de cobertura visible en 3D.
* **Mejoras del Pincel y Desplazamiento**: Se solucionó la pantalla negra del pincel usando opacidad al 50%. Se reparó la herramienta de la manita aplicando `draggable={false}` y `pointer-events: none` a las imágenes base del carro para que el arrastre no se bloquee.
* **Zoom y Rotación**: Se habilitó zoom con scroll de mouse (modalidad directa y atajo con tecla `Ctrl`). Se programó la rotación directa de vinilos en las 4 esquinas de la caja de selección con cursor SVG curvo verde lima.


---

## Historial De Iteraciones

### 2026-06-01 - Integración de wrapstudio-mockup (Herramienta 3D)
* Se descargó el repositorio `wrapstudio-mockup.git` y se extrajo en la carpeta `/wrapstudio-mockup` en la raíz del proyecto.
* Se eliminaron los metadatos de Git locales (`.git/`) del módulo integrado para mantener la estructura de monorepo unificada.
* Se instalaron todas las dependencias requeridas (incluyendo Three.js y WebGL wrappers) ejecutando `npm install` localmente.
* Se configuró el `.gitignore` del proyecto raíz para ignorar `/wrapstudio-mockup/node_modules/` y `/wrapstudio-mockup/dist/`.

### 2026-05-29 - Configuración y Render de Video Promocional en Remotion
* Se creó e inicializó la carpeta `kaze-promo` como subproyecto de video en Remotion.
* Se programó la línea de tiempo y las 5 escenas animadas del video promocional de 30 segundos para Kaze Designs (Intro de marca, demostración del Studio interactivo, galería de portafolio, detrás de cámaras del código y del informe de habilidades, y Outro con CTA).
* Se renderizaron exitosamente los videos MP4 de salida: `kaze-promo/out/kaze-promo-horizontal.mp4` (1920x1080) y `kaze-promo/out/kaze-promo-vertical.mp4` (1080x1920).
* Se eliminó el subdirectorio `.git` local de `kaze-promo` para que pueda subirse limpiamente como parte del monorepo principal.

### 2026-05-21 - Despliegue Exitoso en Railway e Integración de Kaze Studio
* Se completó la lógica del personalizador en React: rotación y escalado de imágenes importadas, prendas base premium optimizadas por IA, visualización de frente/dorso, flujo por pasos y botón de descarga directa de mockup en PNG.
* Se alineó estéticamente el botón **Diseña tu Prenda** en la Navbar al lado de **Cotizar** en todas las vistas (HTML local y Next.js).
* Se actualizó el correo receptor de cotizaciones del backend a `kazecustomdesign@yahoo.com`.
* Se configuró el flujo de compilación para volcar el Studio dentro del servidor de backend (`kaze-site-local/studio`).
* Se realizó el push del código a GitHub y se habilitó el despliegue automático en Railway. El sitio está oficialmente en producción.
* El cliente presentó el MVP con total éxito, destacando los videos e imágenes creados con IA y el branding digital.

### 2026-05-20 - GitHub y Configuración de Railway
* Se creó el repositorio privado `https://github.com/calvin316byBoxesMedia360/kaze-site`.
* Se subió la rama `main` con el historial del proyecto.
* Se agregó `.railwayignore` y `railway.json` para orientar el despliegue a la carpeta `kaze-site-local`.

### 2026-05-18 - Remplazo de Placeholders y Landing Page Larga
* Se generaron 16 imágenes fotorrealistas de alta definición (4K) con IA para reemplazar todos los placeholders de Unsplash en Hero, Servicios, Proyectos, Historia y Catálogos.
* Se guardaron los recursos en `kaze-site-local/assets/images`.
