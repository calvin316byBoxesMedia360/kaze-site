// Botón para volver a la página principal de KAZE desde WrapStudio.
// WrapStudio se publica en /wrapstudio/, así que "/" es la portada del sitio.
export default function HomeButton() {
  return (
    <a href="/" className="home-btn" title="Volver a la página principal de KAZE" aria-label="Inicio: volver a la página principal">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V21h5v-6h4v6h5V9.5" />
      </svg>
      <span className="home-btn-label">Inicio</span>
    </a>
  )
}
