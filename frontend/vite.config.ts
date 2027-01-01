import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5700,
    strictPort: true,
    // Browser hanya mengenal port 5700. Vite meneruskan /api ke backend.
    proxy: { "/api": "http://127.0.0.1:4800" },
  },
});
