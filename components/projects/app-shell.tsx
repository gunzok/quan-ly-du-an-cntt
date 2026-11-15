"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import {
  ChevronsUpDownIcon,
  FolderIcon,
  MenuIcon,
  UsersIcon,
} from "@/components/ui/icons";
import { Menu, MenuItem, MenuSeparator } from "@/components/ui/menu";
import { signOut } from "@/lib/auth/actions";
import { HOME_PATH } from "@/lib/auth/routes";
import { strings } from "@/lib/strings";

const t = strings.projects;
const s = strings.shell;

export type ShellSection = "projects" | "users";

const THEME_KEY = "qlda-theme";
type ThemeChoice = "system" | "light" | "dark";

const navLink =
  "flex min-h-11 items-center gap-2.5 rounded-md px-2.5 text-sm text-text hover:bg-bg-muted hover:text-text sm:min-h-9";
const navLinkActive =
  "bg-bg-muted font-semibold shadow-[inset_2px_0_0_var(--color-primary)]";

/**
 * Khung trang Blueprint (wireframe phương án A): thanh bên có thương hiệu, điều hướng và một hàng
 * tài khoản (menu: email, giao diện, đăng xuất); dưới `lg` thanh bên thành ngăn trượt mở bằng ☰.
 * Dùng chung cho mọi màn sau đăng nhập.
 */
export function AppShell({
  current,
  userName,
  email,
  roleLabel,
  isAdmin,
  children,
}: {
  current: ShellSection;
  userName: string;
  email: string;
  roleLabel: string | null;
  isAdmin: boolean;
  children: ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const displayName = userName || email;

  const sidebar = (
    <SidebarContent
      current={current}
      isAdmin={isAdmin}
      displayName={displayName}
      email={email}
      roleLabel={roleLabel}
    />
  );

  return (
    <div className="flex flex-1 flex-col bg-canvas lg:p-3">
      <div className="flex min-h-full flex-1 flex-col bg-bg lg:flex-row lg:rounded-xl lg:border lg:border-solid lg:border-border">
        <header className="flex h-14 items-center gap-1 border-0 border-b border-solid border-border bg-bg px-2 lg:hidden">
          <DialogPrimitive.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
            <DialogPrimitive.Trigger asChild>
              <button
                type="button"
                aria-label={s.openMenu}
                className="inline-flex size-11 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-text hover:bg-bg-muted"
              >
                <MenuIcon className="size-5" />
              </button>
            </DialogPrimitive.Trigger>
            <DialogPrimitive.Portal>
              <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-text/40 data-[state=open]:animate-fade-in" />
              <DialogPrimitive.Content
                aria-describedby={undefined}
                className="fixed inset-y-0 left-0 z-50 flex w-70 max-w-[85vw] flex-col bg-bg-subtle shadow-pop data-[state=open]:animate-fade-in"
              >
                <DialogPrimitive.Title className="sr-only">
                  {s.navTitle}
                </DialogPrimitive.Title>
                {sidebar}
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          </DialogPrimitive.Root>
          <Brand />
        </header>
        <aside className="hidden bg-bg-subtle lg:flex lg:w-60 lg:shrink-0 lg:flex-col lg:rounded-l-xl lg:border-0 lg:border-r lg:border-solid lg:border-border">
          {sidebar}
        </aside>
        <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      </div>
    </div>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5 px-2">
      <span
        aria-hidden="true"
        className="inline-flex size-7 items-center justify-center rounded-md bg-brand font-mono text-label text-on-brand"
      >
        {strings.app.logoLetters}
      </span>
      <span className="text-sm font-semibold">{strings.app.name}</span>
    </div>
  );
}

function SidebarContent({
  current,
  isAdmin,
  displayName,
  email,
  roleLabel,
}: {
  current: ShellSection;
  isAdmin: boolean;
  displayName: string;
  email: string;
  roleLabel: string | null;
}) {
  return (
    <>
      <div className="flex h-14 items-center px-3">
        <Brand />
      </div>
      <nav aria-label={t.navLabel} className="flex flex-col gap-1 px-3">
        <Link
          href={HOME_PATH}
          aria-current={current === "projects" ? "page" : undefined}
          className={`${navLink} ${current === "projects" ? navLinkActive : ""}`}
        >
          <FolderIcon className="size-4 shrink-0 text-text-muted" />
          {t.navProjects}
        </Link>
        {isAdmin ? (
          <>
            <span className="label mt-3 flex items-center gap-2 px-2.5 pb-1">
              <span
                aria-hidden="true"
                className="inline-block size-1.5 rounded-pill bg-accent"
              />
              {t.navAdminSection}
            </span>
            <Link
              href="/admin/users"
              aria-current={current === "users" ? "page" : undefined}
              className={`${navLink} ${current === "users" ? navLinkActive : ""}`}
            >
              <UsersIcon className="size-4 shrink-0 text-text-muted" />
              {t.navUsers}
            </Link>
          </>
        ) : null}
      </nav>
      <div className="flex-1" />
      <div className="border-0 border-t border-solid border-border p-3">
        <AccountMenu
          displayName={displayName}
          email={email}
          roleLabel={roleLabel}
        />
      </div>
    </>
  );
}

function AccountMenu({
  displayName,
  email,
  roleLabel,
}: {
  displayName: string;
  email: string;
  roleLabel: string | null;
}) {
  const [theme, setTheme] = useState<ThemeChoice>("system");

  // Nhớ lựa chọn giao diện của người dùng (design-system.md mục 5); mặc định theo hệ thống.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved === "light" || saved === "dark") {
        document.documentElement.setAttribute("data-theme", saved);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- đọc lựa chọn đã lưu ở trình duyệt, chỉ có sau khi gắn vào trang
        setTheme(saved);
      }
    } catch {
      // Trình duyệt chặn lưu trữ: dùng chế độ theo hệ thống.
    }
  }, []);

  function choose(next: ThemeChoice) {
    setTheme(next);
    const root = document.documentElement;
    if (next === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", next);
    try {
      if (next === "system") window.localStorage.removeItem(THEME_KEY);
      else window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // Không lưu được thì lần sau về chế độ theo hệ thống.
    }
  }

  const choices: { value: ThemeChoice; label: string }[] = [
    { value: "light", label: s.themeLight },
    { value: "dark", label: s.themeDark },
    { value: "system", label: s.themeSystem },
  ];

  return (
    <Menu
      label={s.accountMenu}
      labelTrigger={false}
      side="top"
      align="stretch"
      triggerClassName="flex min-h-12 w-full cursor-pointer items-center gap-2.5 rounded-md border-0 bg-transparent px-2 text-left font-sans text-text hover:bg-bg-muted"
      trigger={
        <>
          <Avatar name={displayName} size="md" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium">{displayName}</span>
            {roleLabel ? <span className="label">{roleLabel}</span> : null}
          </span>
          <ChevronsUpDownIcon className="size-4 shrink-0 text-text-muted" />
        </>
      }
    >
      <p
        title={email}
        className="truncate px-2.5 pt-2 pb-1 text-xs font-normal text-text-muted"
      >
        <span className="sr-only">{strings.home.signedInAs} </span>
        {email}
      </p>
      <p className="label px-2.5 pt-2 pb-1">{s.appearance}</p>
      {choices.map((choice) => (
        <MenuItem
          key={choice.value}
          role="menuitemradio"
          checked={theme === choice.value}
          keepOpen
          onSelect={() => choose(choice.value)}
        >
          {choice.label}
        </MenuItem>
      ))}
      <MenuSeparator />
      <form action={signOut}>
        <MenuItem type="submit" keepOpen>
          {strings.home.signOut}
        </MenuItem>
      </form>
    </Menu>
  );
}
