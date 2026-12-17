import { APP_START_URL } from "@/shared/constants/appMetadata";

// Any origin works: it only lets URL() resolve a path so we can tell whether
// it stays on this site.
const BASE_URL = "https://app.invalid";

/**
 * The sign-in (or register) link that brings the user back to `returnTo`
 * afterwards.
 */
export function getLoginHref(
  returnTo: string,
  mode: "login" | "register" = "login",
) {
  const query = new URLSearchParams({ mode, next: returnTo });
  return `/login?${query.toString()}`;
}

/**
 * Where to go after signing in: the `next` path from the sign-in link when it
 * is a page of this app, otherwise the start page. Anything that would leave
 * the site ("//evil.example", "https://…", "/\\evil.example") or loop back to
 * the login page falls back.
 */
export function getReturnPath(next: string | null) {
  if (!next?.startsWith("/")) return APP_START_URL;

  const url = new URL(next, BASE_URL);
  if (url.origin !== BASE_URL || url.pathname.startsWith("/login")) {
    return APP_START_URL;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}
