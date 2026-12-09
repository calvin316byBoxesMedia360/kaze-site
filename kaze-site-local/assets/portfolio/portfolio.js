/*
 * ===================================================================
 *  PORTAFOLIO DE KAZE — lista de fotos de la sección "Portafolio"
 * ===================================================================
 *
 *  CÓMO AGREGAR UNA FOTO NUEVA
 *  1. Pon la foto original en la carpeta  kaze-site/portafolio-originales/
 *  2. En PowerShell, dentro de kaze-site, corre:
 *         python tools/optimizar_portafolio.py
 *     (crea la versión ligera .webp y la miniatura, e imprime la línea a copiar)
 *  3. Pega esa línea abajo, en la lista KAZE_PORTFOLIO, y ajusta:
 *       foto       -> nombre del archivo en assets/portfolio/
 *       categoria  -> una de las claves de KAZE_PORTFOLIO_CATEGORIAS
 *       es / en    -> descripción corta en español e inglés
 *  4. Guarda. Las fotos aparecen en el orden de la lista (la primera, primero).
 *
 *  Si no corres el script también funciona: copia la foto (.jpg/.png/.webp)
 *  directamente a kaze-site-local/assets/portfolio/ y pon su nombre en "foto".
 *  Solo que pesará más y la página cargará más lento.
 *
 *  OJO con las comas: cada línea termina en  },
 * ===================================================================
 */

// Botones de filtro. Para una categoría nueva, agrega una línea aquí.
window.KAZE_PORTFOLIO_CATEGORIAS = {
  letreros: { es: "Letreros",          en: "Signs" },
  neon:     { es: "Neón LED",          en: "LED Neon" },
  acrilico: { es: "Acrílico y láser",  en: "Acrylic & laser" },
  bordado:  { es: "Bordado",           en: "Embroidery" },
  ropa:     { es: "Ropa y DTF",        en: "Apparel & DTF" },
  merch:    { es: "Banners y merch",   en: "Banners & merch" },
};

window.KAZE_PORTFOLIO = [
  { foto: "letrero-taqueria.webp",        categoria: "letreros", es: "Letrero exterior para taquería",            en: "Outdoor sign for a taquería" },
  { foto: "neon-restaurante.webp",        categoria: "neon",     es: "Neón LED para restaurante",                 en: "LED neon for a restaurant" },
  { foto: "kit-uniforme-empresa.webp",    categoria: "ropa",     es: "Kit de uniforme: camiseta, gorra y tarjetas", en: "Uniform kit: tee, cap and business cards" },
  { foto: "gorra-bordada.webp",           categoria: "bordado",  es: "Gorra trucker bordada",                     en: "Embroidered trucker cap" },
  { foto: "letrero-market.webp",          categoria: "letreros", es: "Rótulo para fachada de market",             en: "Storefront sign for a market" },
  { foto: "trofeo-acrilico.webp",         categoria: "acrilico", es: "Trofeo de acrílico grabado",                en: "Engraved acrylic award" },
  { foto: "hoodie-dtf.webp",              categoria: "ropa",     es: "Hoodie con impresión DTF a todo color",     en: "Full-color DTF printed hoodie" },
  { foto: "neon-kaze-designs.webp",       categoria: "neon",     es: "Neón LED en pared de concreto",             en: "LED neon on a concrete wall" },
  { foto: "banner-deportivo.webp",        categoria: "merch",    es: "Banner de campeonato deportivo",            en: "Sports championship banner" },
  { foto: "rotulo-restaurante.webp",      categoria: "letreros", es: "Rótulo de aluminio para restaurante",       en: "Aluminum sign for a restaurant" },
  { foto: "termos-grabados-laser.webp",   categoria: "acrilico", es: "Termos grabados con láser",                 en: "Laser-engraved tumblers" },
  { foto: "beanies-bordados.webp",        categoria: "bordado",  es: "Beanies con parche bordado",                en: "Beanies with embroidered patch" },
  { foto: "camisetas-serigrafia.webp",    categoria: "ropa",     es: "Camisetas con serigrafía",                  en: "Screen-printed tees" },
  { foto: "caja-de-luz-oficina.webp",     categoria: "letreros", es: "Caja de luz para oficina",                  en: "Lightbox sign for an office" },
  { foto: "placa-qr-acrilico.webp",       categoria: "acrilico", es: "Placa de acrílico con códigos QR",          en: "Acrylic stand with QR codes" },
  { foto: "camiseta-dtf-evento.webp",     categoria: "ropa",     es: "Camiseta DTF para evento",                  en: "DTF event tee" },
  { foto: "prendas-serigrafia.webp",      categoria: "ropa",     es: "Colección de prendas en serigrafía",        en: "Screen-printed apparel collection" },
  { foto: "llaveros-personalizados.webp", categoria: "merch",    es: "Llaveros personalizados",                   en: "Custom keychains" },
];
