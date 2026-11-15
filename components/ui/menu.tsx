"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";

const MenuContext = createContext<{ close: () => void } | null>(null);

export type MenuProps = {
  /** Nút mở menu (nội dung bên trong nút: biểu tượng hoặc chữ). */
  trigger: ReactNode;
  /** Tên của menu (và của nút mở menu, trừ khi `labelTrigger` tắt). */
  label: string;
  /** Tắt khi nút đã có chữ hiện sẵn (tên truy cập lấy từ chính chữ đó, WCAG 2.5.3). Mặc định bật. */
  labelTrigger?: boolean;
  /** Lớp của nút mở menu (kích thước, hình dạng). */
  triggerClassName?: string;
  /** Hướng mở: xuống (mặc định) hoặc lên (chân thanh bên). */
  side?: "bottom" | "top";
  /** Canh mép phải (mặc định), mép trái hoặc kéo giãn theo khối cha. */
  align?: "end" | "start" | "stretch";
  className?: string;
  children: ReactNode;
};

/**
 * Menu thả theo WAI-ARIA menu button: mũi tên lên xuống, Home/End, Esc đóng và trả focus, bấm ra
 * ngoài hay Tab thì đóng. Mục dùng MenuItem; hộp thoại do khối cha dựng (đừng đặt Dialog bên trong,
 * menu đóng thì Dialog biến mất theo).
 */
export function Menu({
  trigger,
  label,
  labelTrigger = true,
  triggerClassName,
  side = "bottom",
  align = "end",
  className,
  children,
}: MenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const close = useCallback(() => setOpen(false), []);

  const items = useCallback(
    () =>
      Array.from(
        popoverRef.current?.querySelectorAll<HTMLElement>(
          '[role^="menuitem"]:not([aria-disabled="true"])',
        ) ?? [],
      ),
    [],
  );

  // Mở menu: đưa focus vào mục đầu.
  useEffect(() => {
    if (open) items()[0]?.focus();
  }, [open, items]);

  // Bấm ra ngoài thì đóng.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLElement);
    switch (event.key) {
      case "Escape":
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        break;
      case "ArrowDown":
        event.preventDefault();
        list[(index + 1) % list.length]?.focus();
        break;
      case "ArrowUp":
        event.preventDefault();
        list[(index - 1 + list.length) % list.length]?.focus();
        break;
      case "Home":
        event.preventDefault();
        list[0]?.focus();
        break;
      case "End":
        event.preventDefault();
        list[list.length - 1]?.focus();
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  }

  return (
    <div
      ref={rootRef}
      className={cn(align === "stretch" ? "relative w-full" : "relative")}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={labelTrigger ? label : undefined}
        onClick={() => setOpen((value) => !value)}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open ? (
        <MenuContext.Provider value={{ close }}>
          <div
            id={menuId}
            ref={popoverRef}
            role="menu"
            aria-label={label}
            onKeyDown={onKeyDown}
            className={cn(
              "absolute z-30 w-56 rounded-lg border border-solid border-border bg-bg p-1 shadow-pop",
              side === "bottom" ? "top-full mt-1" : "bottom-full mb-1",
              align === "end" && "right-0",
              align === "start" && "left-0",
              align === "stretch" && "inset-x-0 w-auto",
              className,
            )}
          >
            {children}
          </div>
        </MenuContext.Provider>
      ) : null}
    </div>
  );
}

export type MenuItemProps = {
  children: ReactNode;
  onSelect?: () => void;
  tone?: "default" | "danger";
  disabled?: boolean;
  /** "menuitemradio" cho nhóm chọn một (giao diện sáng, tối). */
  role?: "menuitem" | "menuitemradio";
  checked?: boolean;
  /** Mở menu ở bước trước, giữ menu mở sau khi chọn (nhóm chọn một). */
  keepOpen?: boolean;
  type?: "button" | "submit";
};

export function MenuItem({
  children,
  onSelect,
  tone = "default",
  disabled = false,
  role = "menuitem",
  checked,
  keepOpen = false,
  type = "button",
}: MenuItemProps) {
  const menu = useContext(MenuContext);
  return (
    <button
      type={type}
      role={role}
      aria-checked={role === "menuitemradio" ? checked : undefined}
      aria-disabled={disabled || undefined}
      tabIndex={-1}
      onClick={(event) => {
        if (disabled) {
          event.preventDefault();
          return;
        }
        onSelect?.();
        if (!keepOpen) menu?.close();
      }}
      className={cn(
        "flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent px-2.5 text-left font-sans text-sm hover:bg-bg-muted focus-visible:bg-bg-muted focus-visible:outline-none sm:min-h-9",
        "aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-transparent",
        tone === "danger" ? "text-danger" : "text-text",
        checked && "font-semibold",
      )}
    >
      {children}
    </button>
  );
}

export function MenuSeparator() {
  return <div role="separator" className="my-1 h-px bg-border" />;
}
