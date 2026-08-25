import type { BoardTask } from "../types/task";

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseDateOnly(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** PRD §9: due_date < today AND status != DONE (column key != done). */
export function isOverdue(
  task: Pick<BoardTask, "dueDate" | "columnKey">,
  today: Date = new Date(),
): boolean {
  if (!task.dueDate || task.columnKey === "done") {
    return false;
  }

  return parseDateOnly(task.dueDate) < startOfDay(today);
}

export function daysOverdue(
  dueDate: string,
  today: Date = new Date(),
): number {
  const diffMs =
    startOfDay(today).getTime() - parseDateOnly(dueDate).getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}
