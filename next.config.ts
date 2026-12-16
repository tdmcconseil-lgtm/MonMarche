import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Serveur Node autonome, pour un déploiement chez OVH (VPS ou hébergement Node) sans dépendre de Vercel.
  output: "standalone",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
