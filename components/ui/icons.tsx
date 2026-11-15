import type { ReactNode, SVGProps } from "react";

/**
 * Biểu tượng nét 1,5 px tự vẽ cho component nền. Chưa cài bộ Lucide vì design-system.md mục 4
 * còn đánh dấu [CẦN XÁC NHẬN]. Luôn trang trí (aria-hidden): nghĩa phải có ở chữ đi kèm.
 */
type IconProps = Omit<SVGProps<SVGSVGElement>, "children">;

function Icon({
  children,
  className,
  ...props
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className ?? "size-4 shrink-0"}
      {...props}
    >
      {children}
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 8.5l3 3 7-7" />
    </Icon>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </Icon>
  );
}

export function AlertIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M8 2l6.5 11.5h-13z" />
      <path d="M8 6.5v3M8 11.5v.01" />
    </Icon>
  );
}

export function ErrorIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 4.5v4M8 11v.01" />
    </Icon>
  );
}

export function CircleIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="8" cy="8" r="5.25" />
    </Icon>
  );
}

export function HalfCircleIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="8" cy="8" r="5.25" />
      <path d="M8 2.75v10.5a5.25 5.25 0 000-10.5z" fill="currentColor" />
    </Icon>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 4.75V8l2.25 1.5" />
    </Icon>
  );
}

/** Mũi tên tăng dần theo mức ưu tiên: số vạch = mức (1..4). */
export function PriorityIcon({
  level,
  ...props
}: IconProps & { level: 1 | 2 | 3 | 4 }) {
  const bars = [
    { x: 2.5, h: 3 },
    { x: 6, h: 6 },
    { x: 9.5, h: 9 },
    { x: 13, h: 12 },
  ];
  return (
    <Icon {...props}>
      {bars.map((bar, index) => (
        <path
          key={bar.x}
          d={`M${bar.x} 14v-${bar.h}`}
          strokeOpacity={index < level ? 1 : 0.3}
        />
      ))}
    </Icon>
  );
}

export function SpinnerIcon({ className, ...props }: IconProps) {
  return (
    <Icon className={className ?? "size-4 shrink-0 animate-spin"} {...props}>
      <path d="M8 1.75A6.25 6.25 0 1 1 1.75 8" />
    </Icon>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />
    </Icon>
  );
}

export function EllipsisIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 8h.01M8 8h.01M12.5 8h.01" strokeWidth={2.5} />
    </Icon>
  );
}

export function FolderIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2 4.5A1.5 1.5 0 013.5 3h2.6l1.4 1.75h5A1.5 1.5 0 0114 6.25v5.25A1.5 1.5 0 0112.5 13h-9A1.5 1.5 0 012 11.5z" />
    </Icon>
  );
}

export function UsersIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="6" cy="5.5" r="2.5" />
      <path d="M1.5 13c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4" />
      <path d="M10.5 3.2a2.5 2.5 0 010 4.6M12 9.3c1.5.5 2.5 1.8 2.5 3.7" />
    </Icon>
  );
}

export function ChevronsUpDownIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 6l3-3 3 3M5 10l3 3 3-3" />
    </Icon>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 6l4 4 4-4" />
    </Icon>
  );
}

export function PencilIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2.5 13.5l.7-3L11 2.7a1.4 1.4 0 012 2L5.5 12.8z" />
      <path d="M9.8 4l2.2 2.2" />
    </Icon>
  );
}
