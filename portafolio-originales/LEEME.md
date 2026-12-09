# Fotos originales del portafolio

Pon aquí las fotos tal como salen del celular o la cámara (JPG, PNG o WEBP).
Estas fotos NO se suben a GitHub ni a la web (son pesadas); solo sirven de entrada.

Luego, en PowerShell, dentro de la carpeta `kaze-site`:

```powershell
python tools/optimizar_portafolio.py
```

El script crea las versiones ligeras en `kaze-site-local/assets/portfolio/`
e imprime la línea que debes pegar en `kaze-site-local/assets/portfolio/portfolio.js`.
