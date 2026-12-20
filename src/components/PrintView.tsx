"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { buttonClass } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/dictionaries";
import { getResumeRepo } from "@/lib/resume/repo";
import type { ResumeRecord } from "@/lib/resume/schema";
import { TEMPLATES } from "@/templates/registry";
import { PRINT_CSS, pageCss } from "@/templates/resumeStyles";

/**
 * Standalone print view. The editor's Print button renders the same document
 * through /api/render, so this page is for direct links and for printing from
 * the browser with the exact same stylesheet.
 */
export function PrintView({ id, uiLocale }: { id: string; uiLocale: Locale }) {
  const l = uiLocale;
  const repo = useMemo(() => getResumeRepo(uiLocale), [uiLocale]);
  const [record, setRecord] = useState<ResumeRecord | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    repo
      .get(id)
      .then((found) => {
        if (!cancelled) setRecord(found);
      })
      .catch(() => {
        if (!cancelled) setRecord(null);
      });
    return () => {
      cancelled = true;
    };
  }, [repo, id]);

  if (record === undefined) {
    return (
      <main className="px-6 py-24 text-center text-sm text-ink-soft">
        {t(l, "common.loading")}
      </main>
    );
  }

  if (record === null) {
    return (
      <main className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold">{t(l, "errors.notFoundTitle")}</h1>
        <p className="mt-3 text-ink-soft">{t(l, "errors.notFoundBody")}</p>
        <Link href={`/${l}/dashboard`} className={buttonClass("primary", "md", "mt-6")}>
          {t(l, "editor.back")}
        </Link>
      </main>
    );
  }

  const { Component } = TEMPLATES[record.templateId];

  return (
    <>
      <style>{`${PRINT_CSS}${pageCss(record.document.settings.paper, record.templateId)}`}</style>
      <div className="print-toolbar sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-4 py-2.5">
        <span className="text-xs text-ink-soft">{t(l, "print.hint")}</span>
        <div className="flex items-center gap-2">
          <Link href={`/${l}/editor/${record.id}`} className="text-xs text-ink-soft underline underline-offset-4">
            {t(l, "nav.editor")}
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className={buttonClass("primary", "sm")}
          >
            {t(l, "print.print")}
          </button>
        </div>
      </div>
      <div className="cv-shadow mx-auto my-6 w-max print:my-0 print:shadow-none">
        <Component doc={record.document} locale={record.locale} />
      </div>
    </>
  );
}
