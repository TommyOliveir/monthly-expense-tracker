import { CircleAlertIcon } from "lucide-react";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";

interface IRetryAlertProps {
  title: string;
  description: string;
  // "destructive" when nothing can be shown, "default" over saved data.
  variant: "default" | "destructive";
  onRetry: () => void;
}

export const RetryAlert = ({
  title,
  description,
  variant,
  onRetry,
}: IRetryAlertProps) => {
  return (
    <Alert variant={variant} className="px-4 py-3">
      <CircleAlertIcon aria-hidden />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
      <AlertAction className="top-2.5 right-3">
        <Button size="sm" variant="outline" onClick={onRetry}>
          Try again
        </Button>
      </AlertAction>
    </Alert>
  );
};
