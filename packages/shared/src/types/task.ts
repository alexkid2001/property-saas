/** Matches `task_priority` and `kanban_column_key` enums in Supabase migrations. */

export type TaskPriority = "low" | "medium" | "high" | "urgent";

export type KanbanColumnKey =
  | "backlog"
  | "todo"
  | "in_progress"
  | "blocked"
  | "done";

/** Lightweight board representation — counts only, no comment/photo payloads. */
export type BoardTask = {
  id: string;
  title: string;
  priority: TaskPriority;
  columnKey: KanbanColumnKey;
  dueDate: string | null;
  propertyLabel: string;
  unitLabel?: string | null;
  assignee: {
    name: string;
    isFormerUser?: boolean;
  } | null;
  commentCount: number;
  photoCount: number;
};
