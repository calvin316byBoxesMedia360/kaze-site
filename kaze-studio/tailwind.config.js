/** @type {import('tailwindcss').Config} */
// Antes Tailwind se cargaba desde cdn.tailwindcss.com (no apto para producción).
// Ahora se compila con Vite: solo entran al CSS las clases que se usan.
import forms from '@tailwindcss/forms';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [forms],
};
