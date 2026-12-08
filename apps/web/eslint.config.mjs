import { readdirSync } from "node:fs";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const FEATURES = readdirSync(new URL("./src/features", import.meta.url), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

// Inside a feature, its own files are imported with relative paths; anything
// outside it (another feature, shared code, app routes) goes through `@/`.
// Feature files sit at most two folders deep, so `../../../` always leaves.
function featureImportRules(feature) {
  const outside = ["app", "shared", "features", ...FEATURES].filter(
    (name) => name !== feature,
  );

  return {
    files: [`src/features/${feature}/**/*.{ts,tsx}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [`@/features/${feature}`, `@/features/${feature}/*`],
              message: `Inside the ${feature} feature, import its own files with relative paths.`,
            },
            {
              regex: `^(\\.\\./)+(${outside.join("|")})(/|$)`,
              message:
                "Relative imports stay inside the feature. Use '@/features/…' or '@/shared/…' to leave it.",
            },
            {
              regex: "^(\\.\\./){3,}",
              message:
                "Relative imports stay inside the feature. Use '@/features/…' or '@/shared/…' to leave it.",
            },
          ],
        },
      ],
    },
  };
}

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["../*"],
              message: "Use the '@/' alias (maps to src/) instead.",
            },
          ],
        },
      ],
    },
  },
  ...FEATURES.map(featureImportRules),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
