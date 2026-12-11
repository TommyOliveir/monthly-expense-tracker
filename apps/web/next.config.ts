import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Memoizes components and hooks at build time, so the code never needs
  // useMemo/useCallback. "all_errors" fails the build when a component can't
  // be compiled, instead of silently shipping it without memoization.
  reactCompiler: { panicThreshold: "all_errors" },
  // Stamped into the build so an open app can tell a newer deploy is live
  // (GET /version, NewVersionBanner). Vercel sets the commit during builds;
  // local builds leave it empty, which turns the check off.
  env: { APP_VERSION: process.env.VERCEL_GIT_COMMIT_SHA ?? "" },
  async headers() {
    return [
      {
        // Browsers must always re-check the service worker so updates roll out.
        source: "/sw.js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self'",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
