import { readdirSync } from "node:fs";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

function listFolders(path) {
  return readdirSync(new URL(path, import.meta.url), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

// Features are grouped by product: `budget-tracker`, `rentals`, and `core`
// (auth, navigation, pwa) for what both use. `rentals/shared` holds code used
// by two or more rental features; it is not a feature itself.
const GROUPS = listFolders("./src/features");
const FEATURES = GROUPS.flatMap((group) =>
  listFolders(`./src/features/${group}`)
    .filter((name) => name !== "shared")
    .map((name) => ({ group, name })),
);

// The budget tracker and rental management never import each other.
const SEPARATED_FROM = {
  "budget-tracker": "rentals",
  rentals: "budget-tracker",
};

const NO_PARENT_IMPORTS = {
  group: ["../*"],
  message: "Use the '@/' alias (maps to src/) instead.",
};

const LEAVE_FEATURE_MESSAGE =
  "Relative imports stay inside the feature. Use '@/features/…' or '@/shared/…' to leave it.";

// Inside a feature, its own files are imported with relative paths; anything
// outside it (another feature, shared code, app routes) goes through `@/`.
// Feature files sit at most two folders deep, so `../../../` always leaves.
function featureImportRules({ group, name }) {
  const path = `${group}/${name}`;
  const outside = [
    "app",
    "shared",
    "features",
    ...GROUPS,
    ...FEATURES.map((feature) => feature.name),
  ].filter((folder) => folder !== name);
  const separatedFrom = SEPARATED_FROM[group];

  const patterns = [
    {
      group: [`@/features/${path}`, `@/features/${path}/*`],
      message: `Inside the ${name} feature, import its own files with relative paths.`,
    },
    {
      regex: `^(\\.\\./)+(${outside.join("|")})(/|$)`,
      message: LEAVE_FEATURE_MESSAGE,
    },
    { regex: "^(\\.\\./){3,}", message: LEAVE_FEATURE_MESSAGE },
  ];

  if (separatedFrom) {
    patterns.push({
      regex: `^@/features/${separatedFrom}(/|$)`,
      message: `The ${group} features never import ${separatedFrom} code. Move what both need to '@/shared/…' or '@/features/core/…'.`,
    });
  }

  return {
    files: [`src/features/${path}/**/*.{ts,tsx}`],
    rules: { "no-restricted-imports": ["error", { patterns }] },
  };
}

// Shared code never depends on a feature: `src/shared` serves the whole app,
// and `rentals/shared` serves every rental feature.
const sharedImportRules = [
  {
    files: ["src/shared/**/*.{ts,tsx}"],
    regex: "^@/features/",
    message: "Shared code never imports a feature.",
  },
  {
    files: ["src/features/rentals/shared/**/*.{ts,tsx}"],
    regex: "^@/features/(?!rentals/shared(/|$))",
    message: "Rental shared code never imports a feature.",
  },
].map(({ files, regex, message }) => ({
  files,
  rules: {
    "no-restricted-imports": [
      "error",
      { patterns: [NO_PARENT_IMPORTS, { regex, message }] },
    ],
  },
}));

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [NO_PARENT_IMPORTS],
        },
      ],
    },
  },
  ...FEATURES.map(featureImportRules),
  ...sharedImportRules,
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
