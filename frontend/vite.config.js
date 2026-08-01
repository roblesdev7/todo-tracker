import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico"],
      manifest: {
        name: "Todo Tracker",
        short_name: "Todos",
        description: "Lista de tareas personal",
        theme_color: "#6366f1",
        background_color: "#f9fafb",
        display: "standalone",
        start_url: "/todos/",
        scope: "/todos/",
        icons: [
          {
            src: "pwa-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "pwa-512.png",
            sizes: "512x512",
            type: "image/png",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        navigateFallback: "/todos/index.html",
      },
    }),
  ],
  base: "/todos/",
  server: {
    proxy: {
      "/api/todos": {
        target: "http://localhost:8000",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/todos/, ""),
      },
    },
  },
});
