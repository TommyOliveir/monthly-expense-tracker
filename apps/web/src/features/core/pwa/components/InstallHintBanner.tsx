"use client";

import { useState } from "react";
import { useSelectedLayoutSegment } from "next/navigation";
import { toast } from "sonner";
import { APP_NAME } from "@/shared/constants/appMetadata";
import { cn } from "@/shared/lib/utils";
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

interface IInstallHintBannerProps {
  // The root layout skips "(app)": those pages show the banner beside the
  // sidebar, so it doesn't push the sidebar down.
  hiddenInSegment?: string;
  // Width overrides, so it lines up with the page below it.
  className?: string;
}

/** Shown on every page (logged in or not) until the app is installed; closing hides it until reload. */
export const InstallHintBanner = ({
  hiddenInSegment,
  className,
}: IInstallHintBannerProps) => {
  const activeSegment = useSelectedLayoutSegment();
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

  if (hiddenInSegment !== undefined && activeSegment === hiddenInSegment) {
    return null;
  }

  return (
    <>
      {isInstallHintVisible && installMethod && (
        <div
          className={cn(
            "mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6 lg:px-8",
            className,
          )}
        >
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
