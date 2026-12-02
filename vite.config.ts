import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base relativa: funciona tanto en local como en GitHub Pages (/atelier-turnos/)
export default defineConfig({
  base: './',
  plugins: [react()],
});
