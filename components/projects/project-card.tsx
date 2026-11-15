"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar, AvatarGroup } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/dialog";
import { CheckIcon, ClockIcon, EllipsisIcon } from "@/components/ui/icons";
import { Menu, MenuItem, MenuSeparator } from "@/components/ui/menu";
import { formatDate } from "@/lib/projects/format";
import type { Project } from "@/lib/projects/model";
import { strings } from "@/lib/strings";

const t = strings.projects;

export type ProjectAction = "archive" | "restore" | "delete";

const AVATARS_SHOWN = 3;

const cardClass =
  "flex h-full min-w-0 flex-col gap-3 rounded-lg border border-solid border-border bg-bg p-4";

/**
 * Thẻ dự án (wireframe phương án A): tên, tiến độ kèm cờ "N task trễ", hạn và thành viên. Thao
 * tác Sửa, Lưu trữ, Xóa gom vào menu ⋯. `href` là trang dự án: chưa có trang đó (E3) thì bỏ trống,
 * thẻ chưa bấm được; nối khi có route.
 */
export function ProjectCard({
  project,
  isAdmin,
  href,
  onEdit,
  onAction,
}: {
  project: Project;
  isAdmin: boolean;
  href?: string;
  onEdit: (project: Project) => void;
  onAction: (project: Project, action: ProjectAction) => Promise<void>;
}) {
  const [confirming, setConfirming] = useState<ProjectAction | null>(null);
  const canEdit = isAdmin || project.my_role === "pm";
  const archived = project.status === "archived";
  const due = formatDate(project.end_date);
  const late = project.overdue_task_count;
  const done = project.progress === 100;
  const headingId = `project-${project.id}-name`;
  const extraMembers = project.member_count - AVATARS_SHOWN;

  const body = (
    <>
      <h2
        id={headingId}
        className="line-clamp-2 min-h-12 pr-9 text-base font-semibold text-pretty [overflow-wrap:anywhere]"
        title={project.name}
      >
        {project.name}
      </h2>
      {project.description ? (
        <p className="line-clamp-2 text-sm font-normal text-pretty text-text-muted [overflow-wrap:anywhere]">
          {project.description}
        </p>
      ) : null}

      <div className="mt-auto flex flex-col gap-2">
        <div className="flex min-h-7 items-end justify-between gap-2">
          <span className="font-display text-lg tabular-nums">
            {project.progress}%
          </span>
          {archived ? (
            <Badge tone="neutral">{t.card.archived}</Badge>
          ) : late > 0 ? (
            <Badge tone="danger" icon={<ClockIcon className="size-3" />}>
              {t.card.lateTasks(late)}
            </Badge>
          ) : done ? (
            <Badge tone="success" icon={<CheckIcon className="size-3" />}>
              {t.card.done}
            </Badge>
          ) : null}
        </div>
        <div
          role="progressbar"
          aria-valuenow={project.progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={t.card.progressOf(project.name)}
          className="h-1 rounded-sm bg-bg-muted"
        >
          <div
            className={`h-1 rounded-sm ${done ? "bg-success" : "bg-primary"}`}
            style={{ width: `${project.progress}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="font-mono text-code text-text-muted">
            {due ? t.card.dueOn(due) : t.card.dueNone} ·{" "}
            {t.card.taskCount(project.task_count)}
          </span>
          {project.members_preview.length > 0 ? (
            <AvatarGroup label={t.card.membersLabel(project.name)}>
              {project.members_preview.slice(0, AVATARS_SHOWN).map((m) => (
                <Avatar
                  key={m.id}
                  name={m.full_name.trim() || t.card.unnamedMember}
                  size="sm"
                />
              ))}
              {extraMembers > 0 ? (
                <span
                  aria-hidden="true"
                  className="inline-flex size-6 items-center justify-center rounded-pill border border-solid border-border bg-bg-subtle font-mono text-[10px] text-text-muted"
                >
                  +{extraMembers}
                </span>
              ) : null}
            </AvatarGroup>
          ) : (
            <span className="text-xs font-normal text-text-muted">
              {t.card.noMembers}
            </span>
          )}
        </div>
      </div>
    </>
  );

  return (
    <li aria-labelledby={headingId} className="relative">
      {href ? (
        <Link
          href={href}
          className={`${cardClass} text-text hover:bg-bg-subtle hover:text-text`}
        >
          {body}
        </Link>
      ) : (
        <div className={cardClass}>{body}</div>
      )}

      {canEdit ? (
        <div className="absolute top-1 right-1">
          <Menu
            label={t.card.actionsLabel(project.name)}
            triggerClassName="inline-flex size-11 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-text-muted hover:bg-bg-muted hover:text-text sm:size-9"
            trigger={<EllipsisIcon className="size-4" />}
          >
            {!archived ? (
              <MenuItem onSelect={() => onEdit(project)}>
                {t.card.edit}
              </MenuItem>
            ) : null}
            <MenuItem
              onSelect={() => setConfirming(archived ? "restore" : "archive")}
            >
              {archived ? t.card.restore : t.card.archive}
            </MenuItem>
            {isAdmin ? (
              <>
                <MenuSeparator />
                <MenuItem
                  tone="danger"
                  onSelect={() => setConfirming("delete")}
                >
                  {t.card.delete}
                </MenuItem>
              </>
            ) : null}
          </Menu>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirming !== null}
        onOpenChange={(next) => {
          if (!next) setConfirming(null);
        }}
        tone={confirming === "delete" ? "danger" : "primary"}
        title={
          confirming === "restore"
            ? t.confirm.restoreTitle(project.name)
            : confirming === "delete"
              ? t.confirm.deleteTitle(project.name)
              : t.confirm.archiveTitle(project.name)
        }
        description={
          confirming === "restore"
            ? t.confirm.restoreBody
            : confirming === "delete"
              ? t.confirm.deleteBody
              : t.confirm.archiveBody
        }
        confirmLabel={
          confirming === "restore"
            ? t.card.restore
            : confirming === "delete"
              ? t.card.delete
              : t.card.archive
        }
        onConfirm={async () => {
          if (confirming) await onAction(project, confirming);
        }}
      />
    </li>
  );
}
