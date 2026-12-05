"use client";

import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import PersonOutlined from "@mui/icons-material/PersonOutlined";
import WarningAmberOutlined from "@mui/icons-material/WarningAmberOutlined";
import CalendarTodayOutlined from "@mui/icons-material/CalendarTodayOutlined";
import ChatBubbleOutlined from "@mui/icons-material/ChatBubbleOutlined";
import PhotoCameraOutlined from "@mui/icons-material/PhotoCameraOutlined";
import { amber, orange, red, blueGrey as slate } from "@mui/material/colors";
import type { BoardTask, TaskPriority } from "@property-saas/shared";
import { daysOverdue, isOverdue, PRIORITY_LABELS } from "@property-saas/shared";

const priorityColors: Record<TaskPriority, { background: string; text: string; dot: string }> = {
  urgent: { background: red[50], text: red[700], dot: red[500] },
  high: { background: orange[50], text: orange[800], dot: orange[500] },
  medium: { background: amber[50], text: amber[900], dot: amber[500] },
  low: { background: slate[50], text: slate[700], dot: slate[400] },
};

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
  const colors = priorityColors[task.priority];

  const content = (
    <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 }, minWidth: 0 }}>
      <Chip
        size="small"
        label={PRIORITY_LABELS[task.priority]}
        icon={<Box component="span" sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: colors.dot }} />}
        sx={{ mb: 1, borderRadius: 1, bgcolor: colors.background, color: colors.text,
          fontSize: 12, fontWeight: 600, letterSpacing: "0.025em" }}
      />
      <Typography component="h3" variant="subtitle2" sx={{ mb: 1.5, display: "-webkit-box",
        WebkitBoxOrient: "vertical", WebkitLineClamp: 2, overflow: "hidden", overflowWrap: "anywhere" }}>
        {task.title}
      </Typography>
      <Stack spacing={0.5} sx={{ color: "text.secondary" }}>
        <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
          <LocationOnOutlined sx={{ fontSize: 16 }} />
          <Typography variant="caption" noWrap>{formatLocation(task)}</Typography>
        </Stack>
        <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
          <PersonOutlined sx={{ fontSize: 16 }} />
          <Typography variant="caption" noWrap>{formatAssignee(task)}</Typography>
        </Stack>
        {task.dueDate && (
          <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", color: overdue ? "warning.dark" : "inherit" }}>
            {overdue ? <WarningAmberOutlined sx={{ fontSize: 16 }} /> : <CalendarTodayOutlined sx={{ fontSize: 16 }} />}
            <Typography variant="caption" sx={{ fontWeight: overdue ? 500 : 400 }}>
              {overdue ? `${overdueDays} day${overdueDays === 1 ? "" : "s"} overdue` : formatDueDate(task.dueDate)}
            </Typography>
          </Stack>
        )}
      </Stack>
      {(task.commentCount > 0 || task.photoCount > 0) && (
        <Stack direction="row" spacing={1.5} sx={{ mt: 1.5, color: "text.secondary" }}>
          {task.commentCount > 0 && (
            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
              <ChatBubbleOutlined sx={{ fontSize: 16 }} />
              <Typography variant="caption" aria-label={`${task.commentCount} comments`}>{task.commentCount}</Typography>
            </Stack>
          )}
          {task.photoCount > 0 && (
            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
              <PhotoCameraOutlined sx={{ fontSize: 16 }} />
              <Typography variant="caption" aria-label={`${task.photoCount} photos`}>{task.photoCount}</Typography>
            </Stack>
          )}
        </Stack>
      )}
    </CardContent>
  );

  return (
    <Card component="article" variant="outlined" className={className}
      sx={{ borderRadius: 2, minWidth: 0, transition: (theme) => theme.transitions.create("box-shadow"),
        ...(onClick && { "&:hover": { boxShadow: 2 } }) }}>
      {onClick ? (
        <CardActionArea component="div" role="button" onClick={() => onClick(task.id)} aria-label={`Open task: ${task.title}`}>
          {content}
        </CardActionArea>
      ) : content}
    </Card>
  );
}
