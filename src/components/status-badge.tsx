import { Badge } from "@/components/ui/badge";
import { cn } from "cn";

interface StatusBadgeProps {
  status: "success" | "warning" | "error" | "neutral";
  label: string;
  className?: string;
}

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const variant = {
    success: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
    warning: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
    error: "bg-destructive/10 text-destructive",
    neutral: "bg-secondary text-secondary-foreground",
  }[status];

  return <Badge className={cn(variant, "px-2 py-0.5", className)}>{label}</Badge>;
}
