function readVersion(body: unknown) {
  if (typeof body !== "object" || body === null || !("version" in body)) {
    throw new Error("Unexpected /version response");
  }
  return typeof body.version === "string" ? body.version : null;
}

/**
 * The version of the deploy that is live now, or null when it can't be told.
 * Plain fetch, not the shared client: /version is served by this Next app,
 * not the API, and needs no token.
 */
export async function fetchLiveAppVersion() {
  try {
    const response = await fetch("/version", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const body: unknown = await response.json();
    return readVersion(body);
  } catch (error) {
    // Expected on a flaky connection; the next check tries again.
    console.warn("[version] Couldn't check for a new version", error);
    return null;
  }
}
