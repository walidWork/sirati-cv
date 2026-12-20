"use client";

import { Textarea } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/dictionaries";

const SUMMARY_MAX = 1200;

export function SummaryStep({
  summary,
  uiLocale,
  contentDir,
  onChange,
}: {
  summary: string;
  uiLocale: Locale;
  contentDir: "ltr" | "rtl";
  onChange: (next: string) => void;
}) {
  const l = uiLocale;
  return (
    <div>
      <h2 className="font-display text-xl font-semibold">{t(l, "editor.summary")}</h2>
      <p className="mt-1 text-sm leading-relaxed text-ink-soft">
        {t(l, "editor.summaryHint")}
      </p>

      <div className="mt-4">
        <Textarea
          aria-label={t(l, "editor.summary")}
          dir={contentDir}
          rows={8}
          maxLength={SUMMARY_MAX}
          value={summary}
          onChange={(e) => onChange(e.target.value)}
          className="min-h-44"
        />
        <div className="mt-1 flex justify-end">
          <span
            className="text-xs text-ink-soft/80 tabular-nums"
            aria-label={t(l, "editor.summaryCount", {
              count: summary.length,
              max: SUMMARY_MAX,
            })}
          >
            <span dir="ltr">
              {summary.length} / {SUMMARY_MAX}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
