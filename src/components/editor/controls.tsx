"use client";

import { useEffect, useState, type ReactNode } from "react";

import { Input, cx } from "@/components/ui";

export function moveInArray<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const copy = [...items];
  const a = copy[index];
  const b = copy[target];
  if (a === undefined || b === undefined) return items;
  copy[index] = b;
  copy[target] = a;
  return copy;
}

export function IconButton({
  children,
  label,
  onClick,
  disabled,
  className,
}: {
  children: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sm text-ink-soft transition-colors hover:bg-black/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:pointer-events-none disabled:opacity-30",
        className,
      )}
    >
      {children}
    </button>
  );
}

/**
 * Comma-separated tags input. Keeps a local draft string so typing a trailing
 * comma does not get swallowed by the round-trip through the string array.
 */
export function TagsInput({
  value,
  onChange,
  dir,
  invalid,
  onBlur,
  ariaLabel,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  dir: "ltr" | "rtl";
  invalid?: boolean;
  onBlur?: () => void;
  ariaLabel?: string;
}) {
  const [text, setText] = useState(() => value.join(", "));
  const external = value.join("\u0001");

  useEffect(() => {
    const parsed = text
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .join("\u0001");
    if (parsed !== external) setText(value.join(", "));
    // Only react to external changes (switching CV, undo); local typing is
    // already reflected in `text`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [external]);

  return (
    <Input
      dir={dir}
      aria-label={ariaLabel}
      aria-invalid={invalid || undefined}
      value={text}
      onBlur={onBlur}
      onChange={(event) => {
        setText(event.target.value);
        onChange(
          event.target.value
            .split(",")
            .map((part) => part.trim())
            .filter(Boolean),
        );
      }}
    />
  );
}
