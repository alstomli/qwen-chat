import tseslint from "typescript-eslint";

const TEMPORARY_EXEMPTIONS = {
  "request parsing and auth": [
    "src/lib/protocol.ts",
    "src/lib/chat-settings.ts",
    "src/lib/settings-access.ts",
    "src/lib/image-input.ts",
    "src/lib/image-request.ts",
    "src/lib/model-status.ts",
    "src/app/api/chat/route.ts",
    "src/app/auth/callback/route.ts",
    "src/lib/auth.ts",
    "src/lib/google-user.ts",
    "src/lib/registration.ts",
    "src/lib/request-deadline.ts",
  ],
  "stored records and diagnostics": [
    "src/lib/generated-image.ts",
    "src/lib/image-reference.ts",
    "src/lib/image-reference-server.ts",
    "src/lib/image-origin.ts",
    "src/lib/web-search.ts",
    "src/lib/diagnostics.ts",
    "src/lib/request-trace.ts",
    "src/lib/history-metadata.ts",
    "src/components/request-diagnostics.tsx",
    "src/components/web-sources.tsx",
  ],
  "cloud history": [
    "src/lib/cloud-history.ts",
    "src/lib/use-cloud-history.ts",
    "src/lib/use-image-jobs.ts",
  ],
  "UI and storage": [
    "src/components/chat-workspace.tsx",
    "src/components/account-form.tsx",
    "src/components/answer-paint.tsx",
    "src/lib/storage.ts",
    "src/lib/account-storage.ts",
    "src/lib/models.ts",
    "src/lib/server.ts",
    "src/lib/supabase/server.ts",
  ],
  "tests and fixtures": ["tests/**/*.ts"],
};

const SHARED_UTILITIES = "src/lib/shared/**/*.ts";

export default tseslint.config(
  { ignores: [".next/**", ".next-integration/**", "node_modules/**", "next-env.d.ts"] },
  {
    files: ["src/**/*.{ts,tsx}", "tests/**/*.ts"],
    languageOptions: { parser: tseslint.parser },
    plugins: { "@typescript-eslint": tseslint.plugin },
    rules: {
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
    },
  },
  {
    files: Object.values(TEMPORARY_EXEMPTIONS).flat(),
    rules: { "@typescript-eslint/consistent-type-assertions": "off" },
  },
  {
    files: [SHARED_UTILITIES],
    rules: { "@typescript-eslint/consistent-type-assertions": "off" },
  },
);
