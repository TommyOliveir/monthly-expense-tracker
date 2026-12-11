// apps/web/env.d.ts
namespace NodeJS {
  interface ProcessEnv {
    NEXT_PUBLIC_API_BASE_URL: string;
    NEXT_PUBLIC_GOOGLE_CLIENT_ID?: string;
    // Set by next.config.ts `env` at build time, never by hand.
    APP_VERSION?: string;
  }
}
