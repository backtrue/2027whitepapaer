import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { cloudflare } from "@cloudflare/vite-plugin";
export default defineConfig({
  plugins: [
    react(),
    cloudflare({
      configPath:
        process.env.WHITEPAPER_TARGET === "production"
          ? "wrangler.production.json"
          : "wrangler.jsonc",
    }),
  ],
});
