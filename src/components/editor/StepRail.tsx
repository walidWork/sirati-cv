"use client";

import { useEffect, useRef } from "react";

import { cx } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/dictionaries";

import type { StepStatus } from "./steps";

export type RailItem = {
  id: string;
  label: string;
  status: StepStatus;
};

/**
 * Horizontal step switcher shown under the editor toolbar. It scrolls
 * horizontally on narrow screens and keeps the active step centred.
 */
export function StepRail({
  items,
  activeId,
  onSelect,
  locale,
}: {
  items: RailItem[];
  activeId: string | null;
  onSelect: (id: string) => void;
  locale: Locale;
}) {
  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [activeId]);

  return (
    <nav
      aria-label={t(locale, "editor.stepRailLabel")}
      className="border-b border-line bg-white/70"
    >
      <ol className="mx-auto flex max-w-[1500px] items-center gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden">
        {items.map((item, index) => {
          const active = item.id === activeId;
          const suffix =
            item.status === "error"
              ? ` — ${t(locale, "editor.stepError")}`
              : item.status === "complete"
                ? ` — ${t(locale, "editor.stepComplete")}`
                : "";
          return (
            <li key={item.id} className="shrink-0">
              <button
                ref={active ? activeRef : undefined}
                type="button"
                onClick={() => onSelect(item.id)}
                aria-current={active ? "step" : undefined}
                aria-label={`${index + 1}. ${item.label}${suffix}`}
                title={item.label}
                className={cx(
                  "flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                  active
                    ? "bg-ink text-white"
                    : "text-ink-soft hover:bg-black/5 hover:text-ink",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cx(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums",
                    active
                      ? "bg-white/20 text-white"
                      : item.status === "error"
                        ? "bg-red-100 text-red-700"
                        : item.status === "complete"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-paper text-ink-soft",
                  )}
                >
                  {item.status === "complete" && !active ? "✓" : index + 1}
                </span>
                <span className="max-w-40 truncate">{item.label}</span>
                {item.status === "error" ? (
                  <span
                    aria-hidden="true"
                    className={cx(
                      "h-1.5 w-1.5 shrink-0 rounded-full",
                      active ? "bg-red-300" : "bg-red-500",
                    )}
                  />
                ) : null}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
