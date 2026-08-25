import type { TaskPriority } from "../types/task";

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "LOW",
  medium: "MEDIUM",
  high: "HIGH",
  urgent: "URGENT",
};

export const PRIORITY_STYLES: Record<
  TaskPriority,
  { badge: string; dot: string }
> = {
  urgent: {
    badge: "bg-red-50 text-red-700",
    dot: "bg-red-500",
  },
  high: {
    badge: "bg-orange-50 text-orange-700",
    dot: "bg-orange-500",
  },
  medium: {
    badge: "bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
  },
  low: {
    badge: "bg-slate-50 text-slate-600",
    dot: "bg-slate-400",
  },
};
