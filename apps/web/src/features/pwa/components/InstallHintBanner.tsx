"use client";

import { useState } from "react";
import { toast } from "sonner";
import { APP_NAME } from "@/shared/constants/appMetadata";
import { runAsyncAction } from "@/shared/lib/runAsyncAction";
import { InstallHint } from "./InstallHint";
import { IosInstallGuideDialog } from "./IosInstallGuideDialog";
import { useInstallHint } from "../hooks/useInstallHint";
import type { IIosInstallGuideContext } from "../types/installPrompt";
import { getLikelySafariShareLayout } from "../utils/getLikelySafariShareLayout";

const DEFAULT_GUIDE_CONTEXT: IIosInstallGuideContext = {
  primaryLayout: "bottom-toolbar",
  siteHost: "",
};

/** Shown on every page (logged in or not) until the app is installed; closing hides it until reload. */
export const InstallHintBanner = () => {
  const {
    installMethod,
    isInstallHintVisible,
    dismissInstallHint,
    promptInstall,
  } = useInstallHint();
  const [isIosGuideOpen, setIsIosGuideOpen] = useState(false);
  // Kept after closing so the dialog's exit animation still has its content.
  const [guideContext, setGuideContext] = useState(DEFAULT_GUIDE_CONTEXT);
  const [isInstalling, setIsInstalling] = useState(false);

  const handleInstall = async () => {
    if (installMethod === "ios-manual") {
      setGuideContext({
        primaryLayout: getLikelySafariShareLayout(navigator.userAgent),
        siteHost: window.location.host,
      });
      setIsIosGuideOpen(true);
      return;
    }

    setIsInstalling(true);
    await runAsyncAction(
      async () => {
        const outcome = await promptInstall();
        if (outcome === "accepted") toast.success(`Installing ${APP_NAME}…`);
      },
      {
        onError: (error) => {
          console.error("Install prompt failed:", error);
          toast.error(
            "Couldn't open the install prompt. Try your browser menu.",
          );
        },
        onSettled: () => setIsInstalling(false),
      },
    );
  };

  return (
    <>
      {isInstallHintVisible && installMethod && (
        <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6 lg:px-8">
          <InstallHint
            installMethod={installMethod}
            isInstalling={isInstalling}
            onInstall={handleInstall}
            onDismiss={dismissInstallHint}
          />
        </div>
      )}
      <IosInstallGuideDialog
        open={isIosGuideOpen}
        onClose={() => setIsIosGuideOpen(false)}
        primaryLayout={guideContext.primaryLayout}
        siteHost={guideContext.siteHost}
      />
    </>
  );
};
