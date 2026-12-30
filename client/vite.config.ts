import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Vite only exposes variables with these prefixes to the site; API_URL is the server's address.
  envPrefix: ['VITE_', 'API_URL'],
  server: {
    port: 5173,
  },
})
