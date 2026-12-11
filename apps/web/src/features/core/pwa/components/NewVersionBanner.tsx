"use client";

import { SparklesIcon } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { APP_NAME } from "@/shared/constants/appMetadata";
import { useNewVersionAvailable } from "../hooks/useNewVersionAvailable";

export const NewVersionBanner = () => {
  const isNewVersionAvailable = useNewVersionAvailable();

  // The live region stays mounted so screen readers announce the change.
  return (
    <div role="status" aria-live="polite">
      {isNewVersionAvailable && (
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 border-b bg-brand/10 px-4 py-2 text-center text-sm text-brand-foreground">
          <p className="flex items-center gap-2">
            <SparklesIcon aria-hidden className="size-4 shrink-0" />
            <span>A new version of {APP_NAME} is ready.</span>
          </p>
          <Button size="sm" onClick={() => window.location.reload()}>
            Update now
          </Button>
        </div>
      )}
    </div>
  );
};
