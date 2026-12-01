import type { ReactNode } from "react";

export function IconButton({
  label,
  onClick,
  active,
  children,
  className = "",
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`icon-button ${active ? "icon-button--active" : ""} ${className}`}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
