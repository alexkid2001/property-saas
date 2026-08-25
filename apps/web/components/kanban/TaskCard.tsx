import type { KeyboardEvent } from "react";
import type { BoardTask } from "@property-saas/shared";
import {
  daysOverdue,
  isOverdue,
  PRIORITY_LABELS,
  PRIORITY_STYLES,
} from "@property-saas/shared";

export type TaskCardProps = {
  task: BoardTask;
  onClick?: (taskId: string) => void;
  className?: string;
};

function formatDueDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(year, month - 1, day));
}

function formatLocation(task: BoardTask): string {
  if (task.unitLabel) {
    return `${task.propertyLabel} · ${task.unitLabel}`;
  }
  return task.propertyLabel;
}

function formatAssignee(task: BoardTask): string {
  if (!task.assignee) {
    return "Unassigned";
  }
  if (task.assignee.isFormerUser) {
    return "Former user";
  }
  return task.assignee.name;
}

export function TaskCard({ task, onClick, className = "" }: TaskCardProps) {
  const overdue = isOverdue(task);
  const overdueDays = task.dueDate && overdue ? daysOverdue(task.dueDate) : 0;
  const priorityStyles = PRIORITY_STYLES[task.priority];

  const handleClick = () => {
    onClick?.(task.id);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!onClick) {
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onClick(task.id);
    }
  };

  return (
    <article
      className={`rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md ${onClick ? "cursor-pointer" : ""} ${className}`.trim()}
      onClick={onClick ? handleClick : undefined}
      onKeyDown={onClick ? handleKeyDown : undefined}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={onClick ? `Open task: ${task.title}` : undefined}
    >
      <div
        className={`mb-2 inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-semibold tracking-wide ${priorityStyles.badge}`}
      >
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${priorityStyles.dot}`}
          aria-hidden
        />
        {PRIORITY_LABELS[task.priority]}
      </div>

      <h3 className="mb-3 line-clamp-2 text-sm font-medium text-slate-900">
        {task.title}
      </h3>

      <div className="space-y-1 text-xs text-slate-600">
        <p className="truncate">
          <span aria-hidden className="mr-1">
            📍
          </span>
          {formatLocation(task)}
        </p>
        <p className="truncate">
          <span aria-hidden className="mr-1">
            👤
          </span>
          {formatAssignee(task)}
        </p>
        {task.dueDate ? (
          overdue ? (
            <p className="font-medium text-amber-700">
              <span aria-hidden className="mr-1">
                ⚠
              </span>
              {overdueDays} day{overdueDays === 1 ? "" : "s"} overdue
            </p>
          ) : (
            <p>
              <span aria-hidden className="mr-1">
                📅
              </span>
              {formatDueDate(task.dueDate)}
            </p>
          )
        ) : null}
      </div>

      {(task.commentCount > 0 || task.photoCount > 0) && (
        <div className="mt-3 flex gap-3 text-xs text-slate-500">
          {task.commentCount > 0 && (
            <span>
              <span aria-hidden className="mr-0.5">
                💬
              </span>
              {task.commentCount}
            </span>
          )}
          {task.photoCount > 0 && (
            <span>
              <span aria-hidden className="mr-0.5">
                📷
              </span>
              {task.photoCount}
            </span>
          )}
        </div>
      )}
    </article>
  );
}
