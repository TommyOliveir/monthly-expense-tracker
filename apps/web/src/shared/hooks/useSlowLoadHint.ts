import { useEffect, useState } from "react";

// A warm API answers in well under a second, so a wait this long means the
// Render instance is starting up after being idle (~1 minute).
export const SLOW_LOAD_HINT_DELAY_MS = 4000;
const SLOW_LOAD_HINT =
  "Waking up the server. After a break this can take up to a minute.";

/** The "waking up" note once loading has taken longer than usual. */
export function useSlowLoadHint() {
  const [hasElapsed, setHasElapsed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(
      () => setHasElapsed(true),
      SLOW_LOAD_HINT_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, []);

  return hasElapsed ? SLOW_LOAD_HINT : undefined;
}
