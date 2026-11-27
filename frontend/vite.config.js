// Vite configuration for the Virtual Store frontend.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173, // The backend (FastAPI) runs on port 8000, so there is no conflict.
  },
});
