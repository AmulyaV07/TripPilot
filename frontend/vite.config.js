// Configures the React app and its static SEO assets.
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

const staticPages = [
  "",
  "/get-app",
  "/about",
  "/help",
  "/contact",
  "/privacy",
  "/terms",
  "/trust",
];
function sitemapPlugin(siteUrl) {
  return {
    name: "trippilot-sitemap",
    generateBundle() {
      const urls = staticPages
        .map((path) => `<url><loc>${siteUrl}${path}</loc></url>`)
        .join("");
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const siteUrl = (env.VITE_SITE_URL || "http://localhost:5173").replace(
    /\/$/,
    "",
  );
  return {
    plugins: [react(), sitemapPlugin(siteUrl)],
    server: {
      host: "0.0.0.0",
      proxy: {
        "/api": {
          target: env.VITE_API_PROXY_TARGET || "http://127.0.0.1:3000",
        },
      },
    },
  };
});
