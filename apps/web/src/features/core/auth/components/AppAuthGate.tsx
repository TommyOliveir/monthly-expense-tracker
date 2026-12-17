"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogInIcon } from "lucide-react";
import { buttonVariants } from "@/shared/components/ui/button";
import { APP_NAME } from "@/shared/constants/appMetadata";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/shared/components/ui/empty";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { useAuth } from "../AuthProvider";
import { getLoginHref } from "../utils/returnPath";

interface IAppAuthGateProps {
  children: ReactNode;
}

// Shown for the moment it takes to restore the stored session.
const SessionSkeleton = () => {
  return (
    <main
      role="status"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8"
    >
      <span className="sr-only">Loading…</span>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-64" />
      </div>
      <Skeleton className="h-48 rounded-xl" />
      <Skeleton className="h-64 rounded-xl" />
    </main>
  );
};

/**
 * Client-side gate for every app page. There is no server-side check yet
 * (tokens live in localStorage), so signed-out visitors get a sign-in prompt
 * instead of empty screens.
 */
export const AppAuthGate = ({ children }: IAppAuthGateProps) => {
  const { isAuthenticated, isLoading } = useAuth();
  const pathname = usePathname();

  if (isLoading) return <SessionSkeleton />;

  if (!isAuthenticated) {
    return (
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <LogInIcon aria-hidden />
            </EmptyMedia>
            <EmptyTitle>Sign in to open {APP_NAME}</EmptyTitle>
            <EmptyDescription>
              Your properties, budget and expenses are saved to your account.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link
              // Signing in brings the user back to this page.
              href={getLoginHref(pathname)}
              className={buttonVariants({ className: "h-10 px-4" })}
            >
              Sign in
            </Link>
          </EmptyContent>
        </Empty>
      </main>
    );
  }

  return children;
};
