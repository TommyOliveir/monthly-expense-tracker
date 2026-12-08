import type { Metadata } from "next";
import Link from "next/link";
import { CompassIcon } from "lucide-react";
import { buttonVariants } from "@/shared/components/ui/button";
import { StatusScreen } from "@/shared/components/StatusScreen";
import { APP_NAME, APP_START_URL } from "@/shared/constants/appMetadata";

export const metadata: Metadata = {
  title: `Page not found · ${APP_NAME}`,
};

const NotFound = () => {
  return (
    <StatusScreen
      icon={<CompassIcon aria-hidden />}
      title="Page not found"
      description="This page doesn't exist or has moved."
      actions={
        <>
          <Link
            href={APP_START_URL}
            className={buttonVariants({ className: "h-10 px-4" })}
          >
            Go to your ledger
          </Link>
          <Link
            href="/"
            className={buttonVariants({
              variant: "outline",
              className: "h-10 px-4",
            })}
          >
            Home
          </Link>
        </>
      }
    />
  );
};

export default NotFound;
