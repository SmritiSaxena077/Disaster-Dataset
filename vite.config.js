import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const isRenderBuild = process.env.RENDER === 'true';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: isRenderBuild
    ? {
        'import.meta.env.VITE_PORTAL_MODE': JSON.stringify(
          process.env.VITE_PORTAL_MODE || 'portal'
        ),
        'import.meta.env.VITE_PORTAL_API_BASE_URL': JSON.stringify(
          process.env.VITE_PORTAL_API_BASE_URL || '/api'
        )
      }
    : undefined,
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{js,jsx}', 'server/**/*.test.{js,jsx}']
  }
});
