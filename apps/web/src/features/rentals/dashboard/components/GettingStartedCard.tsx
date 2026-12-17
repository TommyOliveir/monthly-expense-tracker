import Link from "next/link";
import { CheckCircle2Icon, CircleIcon } from "lucide-react";
import { buttonVariants } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import type { IGettingStartedStep } from "../utils/gettingStarted";

interface IGettingStartedCardProps {
  steps: IGettingStartedStep[];
}

/** A new owner's first steps, with a button for the next one. */
export const GettingStartedCard = ({ steps }: IGettingStartedCardProps) => {
  const doneCount = steps.filter((step) => step.isDone).length;
  const nextStep = steps.find((step) => !step.isDone);

  return (
    <section
      aria-label="Get started"
      className="flex flex-col gap-4 rounded-xl border bg-card p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-display text-xl font-medium">Get started</h2>
        <p className="text-sm text-muted-foreground">
          {doneCount} of {steps.length} done
        </p>
      </div>
      <ol className="flex flex-col gap-2">
        {steps.map((step) => (
          <li
            key={step.label}
            className="flex min-h-9 flex-wrap items-center gap-x-3 gap-y-2"
          >
            {step.isDone ? (
              <CheckCircle2Icon
                aria-hidden
                className="size-5 shrink-0 text-success"
              />
            ) : (
              <CircleIcon
                aria-hidden
                className="size-5 shrink-0 text-muted-foreground"
              />
            )}
            <span
              className={cn(
                "text-sm",
                step.isDone ? "text-muted-foreground" : "font-medium",
              )}
            >
              {step.label}
              {step.isDone && <span className="sr-only"> (done)</span>}
            </span>
            {step === nextStep && (
              <Link
                href={step.href}
                className={cn(buttonVariants({ size: "sm" }), "ml-auto")}
              >
                {step.actionLabel}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
};
