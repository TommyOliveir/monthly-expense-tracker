import { useEffect, useState } from "react";
import { APP_VERSION } from "@/shared/constants/appMetadata";
import { fetchLiveAppVersion } from "../api/appVersion";

// For a tab that stays open and visible for days.
const CHECK_INTERVAL_MS = 30 * 60 * 1000;

/**
 * True once a newer deploy is live than the one this page runs. Checked on
 * load, whenever the app comes back to the foreground (an iPhone home-screen
 * app resumes the old page instead of reloading) and every 30 minutes.
 */
export function useNewVersionAvailable() {
  const [isNewVersionAvailable, setIsNewVersionAvailable] = useState(false);

  useEffect(() => {
    // Local builds have no version to compare.
    if (!APP_VERSION) return;
    let isUnmounted = false;

    const checkForNewVersion = async () => {
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      const liveVersion = await fetchLiveAppVersion();
      if (!isUnmounted && liveVersion && liveVersion !== APP_VERSION) {
        setIsNewVersionAvailable(true);
      }
    };

    void checkForNewVersion();
    document.addEventListener("visibilitychange", checkForNewVersion);
    const intervalId = window.setInterval(
      checkForNewVersion,
      CHECK_INTERVAL_MS,
    );
    return () => {
      isUnmounted = true;
      document.removeEventListener("visibilitychange", checkForNewVersion);
      window.clearInterval(intervalId);
    };
  }, []);

  return isNewVersionAvailable;
}
