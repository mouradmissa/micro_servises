import path from "path";
import { fileURLToPath } from "url";

/** Répertoire du Front (app Next). */
const frontRoot = path.dirname(fileURLToPath(import.meta.url));
/** Racine du dépôt npm workspaces : les deps (tailwind, picocolors, etc.) sont hoistées ici ; Turbopack doit la voir pour résoudre postcss/next. */
const workspaceRoot = path.join(frontRoot, "..");

/** @type {import('next').NextConfig} */
const apiProxyTarget =
  process.env.API_PROXY_TARGET || "http://localhost:8888";

const nextConfig = {
  // Turbopack : uniquement en dev (next dev). En prod le bloc peut perturber next start.
  ...(process.env.NODE_ENV !== "production"
    ? {
        turbopack: {
          root: workspaceRoot,
        },
      }
    : {}),
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async rewrites() {
    // afterFiles : les Route Handlers (app/api/...) sont résolus AVANT le proxy vers la gateway.
    // Un tableau seul peut être traité comme beforeFiles selon la version → risque d'erreurs 500 sur / et /api locales.
    const base = String(apiProxyTarget).replace(/\/$/, "");
    return {
      afterFiles: [
        {
          source: "/api/:path*",
          destination: `${base}/:path*`,
        },
      ],
    };
  },
};

export default nextConfig;
