import { ApiError, UNKNOWN_ERROR_MESSAGE } from "@/shared/api/client";
import { HTTP_STATUS } from "@/shared/api/httpCode";

const FALLBACK_MESSAGE = "Something went wrong. Please try again.";

// A 503 that says only this explains nothing (NestJS's default text, or no
// message at all), so it gets the generic server message.
const BARE_UNAVAILABLE_MESSAGES = new Set([
  UNKNOWN_ERROR_MESSAGE,
  "Service Unavailable",
]);

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    // The API sends a 503 on purpose when a feature is off ("File storage
    // isn't set up yet…"); that message is meant for the user.
    if (
      error.status === HTTP_STATUS.SERVICE_UNAVAILABLE &&
      !BARE_UNAVAILABLE_MESSAGES.has(error.message)
    ) {
      return error.message;
    }
    if (error.status >= 500) {
      return "The server had a problem. Please try again in a moment.";
    }
    return error.message || FALLBACK_MESSAGE;
  }

  // fetch() rejects with a TypeError when the network or server is unreachable.
  if (error instanceof TypeError) {
    return "Can't reach the server. Check your connection and try again.";
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return FALLBACK_MESSAGE;
}
