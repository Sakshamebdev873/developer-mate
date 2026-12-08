import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  // Read PORT from the server's .env in the project root so the proxy always points at the API.
  const rootEnv = loadEnv(mode, "..", "");
  const apiPort = process.env.API_PORT || rootEnv.PORT || 5100;

  return {
    plugins: [react()],
    server: {
      proxy: {
        "/api": { target: `http://localhost:${apiPort}`, changeOrigin: true },
      },
    },
  };
});
