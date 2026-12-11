import { useSlowLoadHint } from "@/shared/hooks/useSlowLoadHint";
import { TrackerContentSkeleton } from "./TrackerSkeleton";

/** Skeleton that explains itself when loading takes longer than usual. */
export const TrackerContentLoading = () => {
  const hint = useSlowLoadHint();

  return <TrackerContentSkeleton hint={hint} />;
};
