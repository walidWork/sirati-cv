"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { Button, buttonClass, cx } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/dictionaries";
import { formatTimestamp } from "@/lib/resume/format";
import { createDocument } from "@/lib/resume/presets";
import { getResumeRepo, isLocalDraftMode } from "@/lib/resume/repo";
import {
  TEMPLATE_IDS,
  type ResumeSummary,
  type TemplateId,
} from "@/lib/resume/schema";
import { TEMPLATES } from "@/templates/registry";

export function DashboardClient({ uiLocale }: { uiLocale: Locale }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const repo = useMemo(() => getResumeRepo(uiLocale), [uiLocale]);
  const localMode = useMemo(() => isLocalDraftMode(), []);

  const [rows, setRows] = useState<ResumeSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setRows(await repo.list());
    } catch {
      setError(t(uiLocale, "errors.generic"));
      setRows([]);
    }
  }, [repo, uiLocale]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function createNew() {
    setBusy(true);
    setError(null);
    try {
      const requested = searchParams.get("template");
      const templateId: TemplateId =
        requested && (TEMPLATE_IDS as readonly string[]).includes(requested)
          ? (requested as TemplateId)
          : "classic";
      const record = await repo.create({
        title: t(uiLocale, "common.untitled"),
        locale: uiLocale,
        templateId,
        document: createDocument({ locale: uiLocale, preset: "student" }),
      });
      router.push(`/${uiLocale}/editor/${record.id}`);
    } catch {
      setError(t(uiLocale, "errors.generic"));
      setBusy(false);
    }
  }

  async function duplicate(id: string) {
    try {
      await repo.duplicate(id);
      await refresh();
    } catch {
      setError(t(uiLocale, "errors.generic"));
    }
  }

  async function remove(id: string) {
    if (!window.confirm(t(uiLocale, "dashboard.deleteConfirm"))) return;
    try {
      await repo.remove(id);
      await refresh();
    } catch {
      setError(t(uiLocale, "errors.generic"));
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {t(uiLocale, "dashboard.title")}
          </h1>
          <p className="mt-2 text-ink-soft">{t(uiLocale, "dashboard.subtitle")}</p>
        </div>
        <Button onClick={createNew} disabled={busy} size="lg">
          <span aria-hidden="true" className="text-lg leading-none">+</span>
          {t(uiLocale, "dashboard.newCv")}
        </Button>
      </div>

      {localMode ? (
        <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {t(uiLocale, "dashboard.localMode")}
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {rows === null ? (
        <p className="mt-16 text-center text-sm text-ink-soft">{t(uiLocale, "common.loading")}</p>
      ) : rows.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-line bg-white/60 px-6 py-16 text-center">
          <h2 className="font-display text-2xl font-semibold">
            {t(uiLocale, "dashboard.emptyTitle")}
          </h2>
          <p className="mx-auto mt-3 max-w-md leading-relaxed text-ink-soft">
            {t(uiLocale, "dashboard.emptyBody")}
          </p>
          <Button onClick={createNew} disabled={busy} className="mt-6">
            {t(uiLocale, "dashboard.newCv")}
          </Button>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex flex-col rounded-xl border border-line bg-white p-5 transition-shadow hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <Link
                  href={`/${uiLocale}/editor/${row.id}`}
                  className="min-w-0 truncate font-display text-xl font-semibold transition-colors hover:text-accent"
                >
                  {row.title || t(uiLocale, "common.untitled")}
                </Link>
              </div>
              <p className="mt-1 text-xs text-ink-soft">
                {t(uiLocale, "dashboard.lastEdited", {
                  date: formatTimestamp(row.updatedAt, uiLocale),
                })}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="rounded-full border border-line px-2 py-0.5 font-semibold tracking-wide uppercase">
                  {row.locale}
                </span>
                <span className="rounded-full bg-paper px-2 py-0.5 text-ink-soft">
                  {t(uiLocale, TEMPLATES[row.templateId].nameKey)}
                </span>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-1.5">
                <Link
                  href={`/${uiLocale}/editor/${row.id}`}
                  className={buttonClass("secondary", "sm")}
                >
                  {t(uiLocale, "common.open")}
                </Link>
                <Button size="sm" variant="ghost" onClick={() => duplicate(row.id)}>
                  {t(uiLocale, "common.duplicate")}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className={cx("text-red-700 hover:bg-red-50")}
                  onClick={() => remove(row.id)}
                >
                  {t(uiLocale, "common.delete")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
