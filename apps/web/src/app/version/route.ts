import { APP_VERSION } from "@/shared/constants/appMetadata";

/** The live deploy's version; open apps compare it with their own (NewVersionBanner). */
export function GET() {
  return Response.json(
    { version: APP_VERSION ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
