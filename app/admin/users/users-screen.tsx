"use client";

import { useCallback, useEffect, useId, useState } from "react";
import type { ApiError } from "@/lib/api/errors";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EllipsisIcon, PencilIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Menu, MenuItem, MenuSeparator } from "@/components/ui/menu";
import { Select } from "@/components/ui/select";
import { fetchUsers, patchUser } from "@/lib/admin/users/client-api";
import {
  displayName,
  formatLastSignIn,
  projectSummary,
} from "@/lib/admin/users/format";
import type { AdminUser } from "@/lib/admin/users/model";
import {
  DEPARTMENT_FILTER_NONE,
  SEARCH_MAX_LENGTH,
} from "@/lib/admin/users/validate";
import { compareDepartments, type Department } from "@/lib/departments/model";
import { strings } from "@/lib/strings";
import { AssignDepartmentDialog } from "./assign-department-dialog";
import { ConfirmDialog } from "./confirm-dialog";
import { DepartmentsDialog } from "./departments-dialog";
import { InviteDialog } from "./invite-dialog";

const t = strings.adminUsers;
const SEARCH_DEBOUNCE_MS = 300;

type ListState =
  | { status: "loading"; items: AdminUser[]; nextCursor: null }
  | { status: "ready"; items: AdminUser[]; nextCursor: string | null }
  | { status: "error"; items: AdminUser[]; nextCursor: null; error: ApiError };

type RowAction = "lock" | "unlock" | "grant" | "revoke";

interface PendingAction {
  user: AdminUser;
  action: RowAction;
}

const ACTION_PATCH: Record<
  RowAction,
  { is_active?: boolean; is_admin?: boolean }
> = {
  lock: { is_active: false },
  unlock: { is_active: true },
  grant: { is_admin: true },
  revoke: { is_admin: false },
};

const ACTION_DONE: Record<RowAction, (name: string) => string> = {
  lock: t.done.locked,
  unlock: t.done.unlocked,
  grant: t.done.granted,
  revoke: t.done.revoked,
};

function confirmText(action: RowAction, name: string) {
  switch (action) {
    case "lock":
      return {
        title: t.confirm.lockTitle(name),
        body: t.confirm.lockBody,
        label: t.lock,
        danger: true,
      };
    case "unlock":
      return {
        title: t.confirm.unlockTitle(name),
        body: t.confirm.unlockBody,
        label: t.unlock,
        danger: false,
      };
    case "grant":
      return {
        title: t.confirm.grantTitle(name),
        body: t.confirm.grantBody,
        label: t.grantAdmin,
        danger: false,
      };
    case "revoke":
      return {
        title: t.confirm.revokeTitle(name),
        body: t.confirm.revokeBody,
        label: t.revokeAdmin,
        danger: true,
      };
  }
}

/** Người dùng có khớp bộ lọc phòng ban không ("" = tất cả, "none" = chưa gán, còn lại là id). */
function matchesDepartment(user: AdminUser, filter: string) {
  if (filter === "") return true;
  if (filter === DEPARTMENT_FILTER_NONE) return user.department === null;
  return user.department?.id === filter;
}

export function UsersScreen({
  currentUserId,
  initialDepartments,
}: {
  currentUserId: string;
  initialDepartments: Department[];
}) {
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [departments, setDepartments] = useState<Department[]>(() =>
    [...initialDepartments].sort(compareDepartments),
  );
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [departmentsOpen, setDepartmentsOpen] = useState(false);
  const [assignUser, setAssignUser] = useState<AdminUser | null>(null);
  const filterId = useId();
  const [reloadToken, setReloadToken] = useState(0);
  const [list, setList] = useState<ListState>({
    status: "loading",
    items: [],
    nextCursor: null,
  });
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [pendingError, setPendingError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  // Tải trang đầu mỗi khi từ khóa (đã chờ gõ xong) đổi hoặc bấm Thử lại.
  useEffect(() => {
    const controller = new AbortController();
    fetchUsers(
      { q: appliedQuery, departmentId: departmentFilter },
      controller.signal,
    )
      .then((result) => {
        if (controller.signal.aborted) return;
        setList(
          result.ok
            ? {
                status: "ready",
                items: result.data.data,
                nextCursor: result.data.next_cursor,
              }
            : {
                status: "error",
                items: [],
                nextCursor: null,
                error: result.error,
              },
        );
      })
      .catch(() => {
        // Bị hủy do đổi từ khóa: bỏ qua.
      });
    return () => controller.abort();
  }, [appliedQuery, departmentFilter, reloadToken]);

  // Chờ người dùng gõ xong rồi mới tìm.
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === appliedQuery) return;
    const timer = setTimeout(() => {
      setList({ status: "loading", items: [], nextCursor: null });
      setAppliedQuery(trimmed);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query, appliedQuery]);

  const retry = useCallback(() => {
    setList({ status: "loading", items: [], nextCursor: null });
    setReloadToken((n) => n + 1);
  }, []);

  async function loadMore() {
    if (list.status !== "ready" || !list.nextCursor) return;
    setLoadingMore(true);
    setLoadMoreError(null);
    const result = await fetchUsers({
      q: appliedQuery,
      cursor: list.nextCursor,
      departmentId: departmentFilter,
    });
    setLoadingMore(false);
    if (!result.ok) {
      setLoadMoreError(result.error.message);
      return;
    }
    setList((prev) => {
      const seen = new Set(prev.items.map((u) => u.id));
      return {
        status: "ready",
        items: [
          ...prev.items,
          ...result.data.data.filter((u) => !seen.has(u.id)),
        ],
        nextCursor: result.data.next_cursor,
      };
    });
  }

  function replaceUser(user: AdminUser) {
    setList((prev) =>
      prev.status === "ready"
        ? {
            ...prev,
            // Người không còn khớp bộ lọc phòng ban (vừa bị chuyển phòng) thì rời khỏi danh sách.
            items: prev.items.flatMap((u) =>
              u.id !== user.id
                ? [u]
                : matchesDepartment(user, departmentFilter)
                  ? [user]
                  : [],
            ),
          }
        : prev,
    );
  }

  function onDepartmentChanged(dept: Department) {
    setDepartments((prev) =>
      [...prev.filter((d) => d.id !== dept.id), dept].sort(compareDepartments),
    );
    // Đổi tên: cập nhật tên phòng ban trên các dòng đang hiển thị.
    setList((prev) =>
      prev.status === "ready"
        ? {
            ...prev,
            items: prev.items.map((u) =>
              u.department?.id === dept.id
                ? { ...u, department: { id: dept.id, name: dept.name } }
                : u,
            ),
          }
        : prev,
    );
  }

  function onDepartmentAssigned(user: AdminUser) {
    setAssignUser(null);
    replaceUser(user);
    setAnnouncement(
      t.done.departmentChanged(
        displayName(user),
        user.department?.name ?? t.noDepartment,
      ),
    );
  }

  function changeFilter(value: string) {
    if (value === departmentFilter) return;
    setList({ status: "loading", items: [], nextCursor: null });
    setLoadMoreError(null);
    setDepartmentFilter(value);
  }

  function openAction(user: AdminUser, action: RowAction) {
    setPendingError(null);
    setPending({ user, action });
  }

  async function runPending() {
    if (!pending) return;
    setWorking(true);
    setPendingError(null);
    const result = await patchUser(
      pending.user.id,
      ACTION_PATCH[pending.action],
    );
    setWorking(false);
    if (!result.ok) {
      setPendingError(result.error.message);
      return;
    }
    replaceUser(result.data.data);
    setAnnouncement(ACTION_DONE[pending.action](displayName(result.data.data)));
    setPending(null);
  }

  function onInvited(user: AdminUser) {
    setInviteOpen(false);
    setList((prev) =>
      prev.status === "ready"
        ? {
            ...prev,
            items: [
              ...(matchesDepartment(user, departmentFilter) ? [user] : []),
              ...prev.items.filter((u) => u.id !== user.id),
            ],
          }
        : prev,
    );
    setAnnouncement(t.invite.success(user.email ?? ""));
  }

  const count = list.status === "ready" ? list.items.length : 0;
  const confirm = pending
    ? confirmText(pending.action, displayName(pending.user))
    : null;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 border-0 border-b border-solid border-border px-4 pt-5 pb-4 sm:px-7">
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="label flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block size-1.5 rounded-pill bg-accent"
            />
            {list.status === "ready" &&
            !list.nextCursor &&
            !appliedQuery &&
            !departmentFilter
              ? t.eyebrowCount(count)
              : t.eyebrow}
          </span>
          <h1 className="font-display text-display-sm">
            {t.heading}
            <span aria-hidden="true" className="text-accent">
              .
            </span>
          </h1>
          <p className="max-w-xl text-sm font-normal text-pretty text-text-muted">
            {t.intro}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setDepartmentsOpen(true)}>
            {t.manageDepartments}
          </Button>
          <Button trailing="→" onClick={() => setInviteOpen(true)}>
            {t.invite.open}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-4 px-4 pt-4 pb-7 sm:px-7">
        <form
          role="search"
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = query.trim();
            if (trimmed !== appliedQuery) {
              setList({ status: "loading", items: [], nextCursor: null });
              setAppliedQuery(trimmed);
            }
          }}
        >
          <Input
            type="search"
            aria-label={t.searchLabel}
            value={query}
            maxLength={SEARCH_MAX_LENGTH}
            placeholder={t.searchPlaceholder}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full sm:w-64"
          />
          <span className="flex w-full items-center gap-2 sm:w-auto">
            <label htmlFor={filterId} className="text-sm whitespace-nowrap">
              {t.departmentFilterLabel}:
            </label>
            <span className="min-w-0 flex-1 sm:w-64 sm:flex-none">
              <Select
                id={filterId}
                value={departmentFilter}
                onChange={(e) => changeFilter(e.target.value)}
                options={[
                  { value: "", label: t.departmentFilterAll },
                  {
                    value: DEPARTMENT_FILTER_NONE,
                    label: t.departmentFilterNone,
                  },
                  ...departments.map((d) => ({
                    value: d.id,
                    label: d.archived ? `${d.name}${t.archivedSuffix}` : d.name,
                  })),
                ]}
              />
            </span>
          </span>
        </form>

        <p role="status" aria-live="polite" className="sr-only">
          {announcement}
        </p>

        <UsersTable
          list={list}
          query={appliedQuery}
          filtered={departmentFilter !== ""}
          currentUserId={currentUserId}
          onAction={openAction}
          onChangeDepartment={setAssignUser}
          onRetry={retry}
        />

        {list.status === "ready" && list.nextCursor && (
          <div className="flex flex-col items-start gap-2">
            <Button
              variant="secondary"
              onClick={loadMore}
              loading={loadingMore}
              loadingText={t.loadingMore}
            >
              {t.loadMore}
            </Button>
            {loadMoreError && (
              <p role="alert" className="text-sm text-danger">
                {loadMoreError}
              </p>
            )}
          </div>
        )}
      </div>

      <InviteDialog
        open={inviteOpen}
        departments={departments.filter((d) => !d.archived)}
        onClose={() => setInviteOpen(false)}
        onInvited={onInvited}
      />

      <DepartmentsDialog
        open={departmentsOpen}
        departments={departments}
        onClose={() => setDepartmentsOpen(false)}
        onChanged={onDepartmentChanged}
      />

      <AssignDepartmentDialog
        user={assignUser}
        departments={departments}
        onClose={() => setAssignUser(null)}
        onAssigned={onDepartmentAssigned}
      />

      <ConfirmDialog
        open={pending !== null}
        title={confirm?.title ?? ""}
        body={confirm?.body ?? ""}
        confirmLabel={working ? t.confirm.working : (confirm?.label ?? "")}
        danger={confirm?.danger ?? false}
        working={working}
        error={pendingError}
        onConfirm={runPending}
        onCancel={() => {
          if (!working) setPending(null);
        }}
      />
    </>
  );
}

/** Nhãn mini của ô khi bảng xếp thành khối ở màn hẹp (dưới `md` ô nào cũng nằm dưới tên). */
const cellLabel =
  "max-md:before:mr-2 max-md:before:font-mono max-md:before:text-label max-md:before:uppercase max-md:before:text-text-muted max-md:before:content-[attr(data-label)]";
const th = "label px-4 py-2 text-left font-medium";
const td = "px-4 py-3 align-middle max-md:block max-md:p-0";

function UsersTable({
  list,
  query,
  filtered,
  currentUserId,
  onAction,
  onChangeDepartment,
  onRetry,
}: {
  list: ListState;
  query: string;
  filtered: boolean;
  currentUserId: string;
  onAction: (user: AdminUser, action: RowAction) => void;
  onChangeDepartment: (user: AdminUser) => void;
  onRetry: () => void;
}) {
  if (list.status === "error") {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-lg border border-solid border-border p-6"
      >
        <p className="font-medium text-danger">{t.loadError}</p>
        <p className="text-text-muted">{list.error.message}</p>
        <Button variant="secondary" onClick={onRetry}>
          {t.retry}
        </Button>
      </div>
    );
  }
  if (list.status === "ready" && list.items.length === 0) {
    return (
      <div className="blueprint-grid flex flex-col items-center gap-2 rounded-lg border border-dashed border-border px-6 py-12 text-center">
        <p className="font-medium">
          {query ? t.emptySearch(query) : filtered ? t.emptyFilter : t.empty}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-solid border-border">
      <table
        className="w-full border-collapse text-left text-sm max-md:block md:table-fixed"
        aria-busy={list.status === "loading" || undefined}
      >
        <caption className="sr-only">{t.tableCaption}</caption>
        <thead className="max-md:sr-only">
          <tr className="border-0 border-b border-solid border-border">
            <th scope="col" className={th}>
              {t.columns.user}
            </th>
            <th scope="col" className={`${th} md:w-60`}>
              {t.columns.department}
            </th>
            <th scope="col" className={`${th} md:w-28`}>
              {t.columns.projects}
            </th>
            <th scope="col" className={`${th} md:w-32`}>
              {t.columns.lastSignIn}
            </th>
            <th scope="col" className={`${th} md:w-40`}>
              {t.columns.status}
            </th>
            <th scope="col" className="w-14 px-2">
              <span className="sr-only">{t.columns.actions}</span>
            </th>
          </tr>
        </thead>
        <tbody className="max-md:block">
          {list.status === "loading" ? (
            <tr>
              <td colSpan={6} className="px-4 py-8 text-center text-text-muted">
                <span role="status">{t.loading}</span>
              </td>
            </tr>
          ) : (
            list.items.map((user) => (
              <UserRow
                key={user.id}
                user={user}
                isSelf={user.id === currentUserId}
                onAction={onAction}
                onChangeDepartment={onChangeDepartment}
              />
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function UserRow({
  user,
  isSelf,
  onAction,
  onChangeDepartment,
}: {
  user: AdminUser;
  isSelf: boolean;
  onAction: (user: AdminUser, action: RowAction) => void;
  onChangeDepartment: (user: AdminUser) => void;
}) {
  const name = displayName(user);
  return (
    <tr className="border-0 border-b border-solid border-border last:border-b-0 max-md:relative max-md:flex max-md:flex-col max-md:gap-2 max-md:p-4 md:h-16">
      <td className={td}>
        <div className="flex min-w-0 items-center gap-3 max-md:pr-12">
          <Avatar name={user.full_name.trim() || user.email || name} />
          <span className="flex min-w-0 flex-col">
            <span className="flex min-w-0 items-center gap-2 font-medium">
              <span className="truncate">
                {user.full_name.trim() || t.noName}
                {isSelf && (
                  <span className="font-normal text-text-muted"> {t.you}</span>
                )}
              </span>
              {user.is_admin ? (
                <Badge tone="primary">{t.adminBadge}</Badge>
              ) : null}
            </span>
            <span
              className="truncate text-xs font-normal text-text-muted"
              title={user.email ?? undefined}
            >
              {user.email}
            </span>
          </span>
        </div>
      </td>
      <td
        className={`${td} max-md:flex max-md:items-center ${cellLabel}`}
        data-label={t.columns.department}
      >
        <div className="flex min-w-0 items-center gap-1">
          {user.department ? (
            <span className="truncate" title={user.department.name}>
              {user.department.name}
            </span>
          ) : (
            <span className="text-text-muted">{t.noDepartment}</span>
          )}
          <button
            type="button"
            aria-label={t.changeDepartmentAction(name)}
            onClick={() => onChangeDepartment(user)}
            className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-text-muted hover:bg-bg-muted hover:text-text sm:size-9"
          >
            <PencilIcon className="size-3.5" />
          </button>
        </div>
      </td>
      <td
        className={`${td} ${user.is_admin || user.project_count > 0 ? "" : "text-text-muted"} ${cellLabel}`}
        data-label={t.columns.projects}
      >
        {projectSummary(user)}
      </td>
      <td
        className={`${td} font-mono text-code md:whitespace-nowrap ${cellLabel}`}
        data-label={t.columns.lastSignIn}
      >
        {formatLastSignIn(user.last_sign_in_at)}
      </td>
      <td className={td}>
        {user.status === "active" ? null : (
          <Badge tone={user.status === "invited" ? "warning" : "neutral"}>
            {t.status[user.status]}
          </Badge>
        )}
      </td>
      <td className="px-2 py-3 text-right align-middle max-md:absolute max-md:top-1 max-md:right-1 max-md:p-0">
        <Menu
          label={t.rowActionsLabel(name)}
          triggerClassName="inline-flex size-11 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-text-muted hover:bg-bg-muted hover:text-text sm:size-9"
          trigger={<EllipsisIcon className="size-4" />}
          className="text-left"
        >
          <MenuItem onSelect={() => onChangeDepartment(user)}>
            {t.assign.title(name)}
          </MenuItem>
          {user.is_admin ? (
            <MenuItem
              disabled={isSelf}
              onSelect={() => onAction(user, "revoke")}
            >
              {t.revokeAdmin}
            </MenuItem>
          ) : (
            <MenuItem
              disabled={!user.is_active}
              onSelect={() => onAction(user, "grant")}
            >
              {t.grantAdmin}
            </MenuItem>
          )}
          <MenuSeparator />
          {user.is_active ? (
            <MenuItem
              tone="danger"
              disabled={isSelf}
              onSelect={() => onAction(user, "lock")}
            >
              {t.lock}
            </MenuItem>
          ) : (
            <MenuItem onSelect={() => onAction(user, "unlock")}>
              {t.unlock}
            </MenuItem>
          )}
          {isSelf ? (
            <p className="px-2.5 py-1.5 text-xs font-normal text-text-muted">
              {t.selfActionHint}
            </p>
          ) : null}
        </Menu>
      </td>
    </tr>
  );
}
