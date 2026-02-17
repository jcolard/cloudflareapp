import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import tailwind from "@astrojs/tailwind";

export default defineConfig({
  // SSR côté serveur — indispensable pour le rendu dynamique + SEO
  output: "server",

  adapter: cloudflare({
    // "advanced" expose l'objet `cf`, les bindings D1, KV, etc.
    platformProxy: {
      enabled: true, // Active le proxy local (wrangler) pendant `astro dev`
    },
  }),

  integrations: [tailwind()],
});
