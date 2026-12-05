import type { TaskPriority } from "../types/task";

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "LOW",
  medium: "MEDIUM",
  high: "HIGH",
  urgent: "URGENT",
};
