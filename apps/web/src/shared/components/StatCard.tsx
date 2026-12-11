import { Card } from "@/shared/components/ui/card";

interface IStatCardProps {
  label: string;
  value: string;
  // How the value splits up ("Tenants ₱30,000.00 · Guests ₱4,500.00").
  breakdown?: string;
  hint?: string;
}

export const StatCard = ({ label, value, breakdown, hint }: IStatCardProps) => {
  return (
    <Card className="gap-1 px-4 py-4 sm:px-5 sm:py-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-display text-xl font-medium tabular-nums [overflow-wrap:anywhere] sm:text-2xl">
        {value}
      </p>
      {breakdown && <p className="text-sm">{breakdown}</p>}
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </Card>
  );
};
