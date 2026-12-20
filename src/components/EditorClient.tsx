"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { DesignStep } from "@/components/editor/DesignStep";
import { PersonalStep } from "@/components/editor/PersonalStep";
import { PreviewPane } from "@/components/editor/PreviewPane";
import { SectionStep } from "@/components/editor/SectionStep";
import { StepRail, type RailItem } from "@/components/editor/StepRail";
import { SummaryStep } from "@/components/editor/SummaryStep";
import { moveInArray } from "@/components/editor/controls";
import {
  CORE_SECTION_STEPS,
  buildSteps,
  stepLabel,
  stepSection,
  stepStatus,
  validateStep,
  type EditorStep,
} from "@/components/editor/steps";
import { Button, Card, buttonClass, cx } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/dictionaries";
import { SECTION_META, createSection } from "@/lib/resume/presets";
import { getResumeRepo, isLocalDraftMode } from "@/lib/resume/repo";
import type {
  ExportRequest,
  ResumeDocument,
  ResumeRecord,
  ResumeSection,
  SectionType,
  TemplateId,
} from "@/lib/resume/schema";

type SaveState = "idle" | "pending" | "saving" | "saved" | "error";
type ExportFormat = "pdf" | "docx" | "txt";

function safeFileName(raw: string): string {
  const base = raw
    .trim()
    .replace(/[^\p{L}\p{N}._-]+/gu, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 60);
  return base || "cv";
}

function savePayload(snapshot: ResumeRecord) {
  return {
    title: snapshot.title,
    locale: snapshot.locale,
    templateId: snapshot.templateId,
    document: snapshot.document,
  };
}

export function EditorClient({ id, uiLocale }: { id: string; uiLocale: Locale }) {
  const l = uiLocale;
  const router = useRouter();
  const repo = useMemo(() => getResumeRepo(uiLocale), [uiLocale]);
  const localMode = useMemo(() => isLocalDraftMode(), []);

  const [record, setRecord] = useState<ResumeRecord | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [exporting, setExporting] = useState<ExportFormat | "print" | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [pages, setPages] = useState(1);
  const [view, setView] = useState<"edit" | "preview">("edit");

  // Step-by-step form state
  const [stepId, setStepId] = useState("personal");
  const [attemptedSteps, setAttemptedSteps] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [touched, setTouched] = useState<Record<string, true>>({});
  const [focusTick, setFocusTick] = useState(0);

  const skipNextSave = useRef(true);
  const saveTimer = useRef<number | null>(null);
  const dirtyRef = useRef(false);
  const recordRef = useRef<ResumeRecord | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // ---- Load -------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    repo
      .get(id)
      .then((found) => {
        if (cancelled) return;
        if (!found) {
          setStatus("missing");
          return;
        }
        skipNextSave.current = true;
        setRecord(found);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [repo, id]);

  useEffect(() => {
    recordRef.current = record;
  }, [record]);

  // ---- Autosave (debounced 700 ms) ---------------------------------------
  const persist = useCallback(
    async (snapshot: ResumeRecord) => {
      setSaveState("saving");
      try {
        await repo.save(snapshot.id, savePayload(snapshot));
        if (recordRef.current === snapshot) {
          dirtyRef.current = false;
          setSaveState("saved");
        }
      } catch {
        if (recordRef.current === snapshot) {
          dirtyRef.current = true;
          setSaveState("error");
        }
      }
    },
    [repo],
  );

  useEffect(() => {
    if (!record || status !== "ready") return;
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    dirtyRef.current = true;
    setSaveState("pending");
    const snapshot = record;
    const timer = window.setTimeout(() => {
      saveTimer.current = null;
      void persist(snapshot);
    }, 700);
    saveTimer.current = timer;
    return () => window.clearTimeout(timer);
  }, [record, status, persist]);

  /** Saves any pending edit immediately (used before navigating away). */
  const flushSave = useCallback(async () => {
    if (saveTimer.current !== null) {
      window.clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    const snapshot = recordRef.current;
    if (!snapshot || !dirtyRef.current) return;
    dirtyRef.current = false;
    await persist(snapshot);
  }, [persist]);

  // Best-effort save when the tab is hidden or the editor unmounts.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") void flushSave();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [flushSave]);

  useEffect(
    () => () => {
      if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
      const snapshot = recordRef.current;
      if (snapshot && dirtyRef.current) {
        dirtyRef.current = false;
        void repo.save(snapshot.id, savePayload(snapshot)).catch(() => {});
      }
    },
    [repo],
  );

  // ---- Step derivation & validation --------------------------------------
  const docOrNull = record?.document ?? null;
  const steps = useMemo(() => (docOrNull ? buildSteps(docOrNull) : []), [docOrNull]);

  const stepStates = useMemo(() => {
    if (!docOrNull) return [];
    return steps.map((step) => {
      const errors = validateStep(step, docOrNull);
      return {
        step,
        errors,
        status: stepStatus(step, docOrNull, errors, attemptedSteps.has(step.id)),
      };
    });
  }, [steps, docOrNull, attemptedSteps]);

  const foundIndex = steps.findIndex((step) => step.id === stepId);
  const activeIndex = foundIndex === -1 ? 0 : foundIndex;
  const activeStep: EditorStep | null = steps[activeIndex] ?? null;
  const activeState = stepStates[activeIndex] ?? null;

  const contentLocale = record?.locale;
  const railItems: RailItem[] = useMemo(() => {
    if (!docOrNull || !contentLocale) return [];
    return stepStates.map(({ step, status }) => ({
      id: step.id,
      label: stepLabel(step, docOrNull, contentLocale, uiLocale),
      status,
    }));
  }, [stepStates, docOrNull, contentLocale, uiLocale]);

  // After a failed "Next", focus and reveal the first invalid control.
  useEffect(() => {
    if (focusTick === 0) return;
    const panel = panelRef.current;
    if (!panel) return;
    const invalid = panel.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (invalid) {
      invalid.focus({ preventScroll: true });
      invalid.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [focusTick]);

  const handlePages = useCallback((count: number) => setPages(count), []);

  const touchField = useCallback((key: string) => {
    setTouched((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  }, []);

  // ---- Mutations ---------------------------------------------------------
  const mutateDoc = useCallback(
    (updater: (doc: ResumeDocument) => ResumeDocument) => {
      setRecord((prev) => (prev ? { ...prev, document: updater(prev.document) } : prev));
    },
    [],
  );

  function updateSettings(patch: Partial<ResumeDocument["settings"]>) {
    mutateDoc((doc) => ({ ...doc, settings: { ...doc.settings, ...patch } }));
  }

  function updatePersonal(patch: Partial<ResumeDocument["personal"]>) {
    mutateDoc((doc) => ({ ...doc, personal: { ...doc.personal, ...patch } }));
  }

  function updateSection(
    sectionId: string,
    updater: (section: ResumeSection) => ResumeSection,
  ) {
    mutateDoc((doc) => ({
      ...doc,
      sections: doc.sections.map((section) =>
        section.id === sectionId ? updater(section) : section,
      ),
    }));
  }

  function changeTemplate(templateId: TemplateId) {
    setRecord((prev) => (prev ? { ...prev, templateId } : prev));
  }

  /** Switching the CV language also translates headings the user never renamed. */
  function changeCvLocale(next: Locale) {
    setRecord((prev) => {
      if (!prev) return prev;
      const previous = prev.locale;
      const sections = prev.document.sections.map((section) => {
        const titles = SECTION_META[section.type].titles;
        return section.title === titles[previous]
          ? { ...section, title: titles[next] }
          : section;
      });
      return { ...prev, locale: next, document: { ...prev.document, sections } };
    });
  }

  // ---- Export ------------------------------------------------------------
  function payload(): ExportRequest | null {
    if (!record) return null;
    return {
      title: record.title,
      locale: record.locale,
      templateId: record.templateId,
      document: record.document,
    };
  }

  async function exportAs(format: ExportFormat) {
    const body = payload();
    if (!body) return;
    setExporting(format);
    setExportError(null);
    try {
      const response = await fetch(`/api/export/${format}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (response.status === 503) {
        setExportError(t(l, "errors.exportUnavailableBody"));
        return;
      }
      if (!response.ok) {
        setExportError(t(l, "editor.exportFailed"));
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${safeFileName(body.document.personal.fullName || body.title || "cv")}.${format}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      setExportError(t(l, "editor.exportFailed"));
    } finally {
      setExporting(null);
    }
  }

  async function printResume() {
    const body = payload();
    if (!body) return;
    setExporting("print");
    setExportError(null);
    // Open the tab synchronously, before the await, so popup blockers allow it.
    const tab = window.open("", "_blank");
    try {
      const response = await fetch("/api/render", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error("render failed");
      const html = await response.text();
      if (tab) {
        tab.document.open();
        tab.document.write(html);
        tab.document.close();
        tab.focus();
      } else {
        setExportError(t(l, "errors.generic"));
      }
    } catch {
      tab?.close();
      setExportError(t(l, "editor.exportFailed"));
    } finally {
      setExporting(null);
    }
  }

  // ---- Loading / missing states -----------------------------------------
  if (status === "loading") {
    return (
      <main className="mx-auto max-w-3xl px-6 py-24 text-center text-sm text-ink-soft">
        {t(l, "common.loading")}
      </main>
    );
  }

  if (status !== "ready" || !record) {
    return (
      <main className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold">
          {t(l, "errors.notFoundTitle")}
        </h1>
        <p className="mt-3 text-ink-soft">{t(l, "errors.notFoundBody")}</p>
        <Link href={`/${l}/dashboard`} className={buttonClass("primary", "md", "mt-6")}>
          {t(l, "editor.back")}
        </Link>
      </main>
    );
  }

  // ---- Ready: step-by-step form + live preview ---------------------------
  const currentRecord: ResumeRecord = record;
  const doc = currentRecord.document;
  const contentDir = currentRecord.locale === "ar" ? "rtl" : "ltr";
  const currentSection = activeStep ? stepSection(activeStep, doc) : null;
  const currentSectionIndex = currentSection
    ? doc.sections.findIndex((section) => section.id === currentSection.id)
    : -1;
  const sectionCount = doc.sections.length;
  const currentErrors = activeState?.errors ?? {};
  const showSummaryError =
    Boolean(activeStep && attemptedSteps.has(activeStep.id)) &&
    Object.keys(currentErrors).length > 0;
  const showError = (key: string) =>
    Boolean(activeStep && (attemptedSteps.has(activeStep.id) || touched[key]));

  const saveLabel =
    saveState === "pending" || saveState === "saving"
      ? t(l, "common.saving")
      : saveState === "saved"
        ? t(l, "common.saved")
        : saveState === "error"
          ? t(l, "editor.unsavedChanges")
          : "";

  function selectStep(nextId: string) {
    setStepId(nextId);
    setTouched({});
    panelRef.current?.scrollIntoView({ block: "start" });
  }

  function handleNext() {
    if (!record || !activeStep) return;
    const errors = validateStep(activeStep, record.document);
    if (Object.keys(errors).length > 0) {
      setAttemptedSteps((prev) => new Set(prev).add(activeStep.id));
      setFocusTick((tick) => tick + 1);
      return;
    }
    if (activeIndex < steps.length - 1) {
      const next = steps[activeIndex + 1];
      if (next) selectStep(next.id);
    } else {
      void finish();
    }
  }

  async function finish() {
    await flushSave();
    router.push(`/${l}/dashboard`);
  }

  function handleBack() {
    if (activeIndex > 0) {
      const previous = steps[activeIndex - 1];
      if (previous) selectStep(previous.id);
    }
  }

  function handleMoveSection(sectionId: string, direction: -1 | 1) {
    mutateDoc((current) => {
      const index = current.sections.findIndex((section) => section.id === sectionId);
      if (index === -1) return current;
      return { ...current, sections: moveInArray(current.sections, index, direction) };
    });
  }

  function handleDeleteSection(sectionId: string) {
    if (!window.confirm(t(l, "editor.deleteSectionConfirm"))) return;
    const index = steps.findIndex((step) => step.id === sectionId);
    const fallback = index > 0 ? steps[index - 1] : null;
    mutateDoc((current) => ({
      ...current,
      sections: current.sections.filter((section) => section.id !== sectionId),
    }));
    if (stepId === sectionId) {
      setStepId(fallback ? fallback.id : "personal");
      setTouched({});
    }
  }

  function handleAddSection(type: SectionType) {
    const section = createSection(type, currentRecord.locale);
    mutateDoc((current) => {
      // A re-added core section goes back to its usual place (education before
      // experience, …); extra sections are appended.
      const rank = CORE_SECTION_STEPS.indexOf(type);
      if (rank === -1) return { ...current, sections: [...current.sections, section] };
      const insertAt = current.sections.findIndex(
        (existing) => CORE_SECTION_STEPS.indexOf(existing.type) > rank,
      );
      const sections = [...current.sections];
      sections.splice(insertAt === -1 ? sections.length : insertAt, 0, section);
      return { ...current, sections };
    });
    selectStep(section.id);
  }

  function renderStep() {
    if (!activeStep) return null;
    switch (activeStep.kind) {
      case "personal":
        return (
          <PersonalStep
            personal={doc.personal}
            uiLocale={l}
            contentDir={contentDir}
            errors={currentErrors}
            showError={showError}
            onTouch={touchField}
            onChange={updatePersonal}
          />
        );
      case "summary":
        return (
          <SummaryStep
            summary={doc.summary}
            uiLocale={l}
            contentDir={contentDir}
            onChange={(next) =>
              mutateDoc((current) => ({ ...current, summary: next }))
            }
          />
        );
      case "section": {
        const sectionId = activeStep.sectionId;
        return (
          <SectionStep
            section={currentSection}
            sectionType={activeStep.sectionType}
            uiLocale={l}
            contentLocale={currentRecord.locale}
            contentDir={contentDir}
            sectionIndex={currentSectionIndex}
            sectionCount={sectionCount}
            errors={currentErrors}
            showError={showError}
            onTouch={touchField}
            onSectionChange={(updater) => {
              if (sectionId) updateSection(sectionId, updater);
            }}
            onMoveSection={(direction) => {
              if (sectionId) handleMoveSection(sectionId, direction);
            }}
            onDeleteSection={() => {
              if (sectionId) handleDeleteSection(sectionId);
            }}
            onAddMissing={() => handleAddSection(activeStep.sectionType)}
          />
        );
      }
      case "design":
        return (
          <DesignStep
            record={currentRecord}
            uiLocale={l}
            onTemplateChange={changeTemplate}
            onLocaleChange={changeCvLocale}
            onSettingsChange={updateSettings}
            onAddSection={handleAddSection}
          />
        );
    }
  }

  return (
    <>
      {/* Top bar */}
      <div className="sticky top-14 z-20 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-6">
          <Link
            href={`/${l}/dashboard`}
            onClick={() => void flushSave()}
            className="inline-flex items-center gap-1 text-sm text-ink-soft transition-colors hover:text-ink"
          >
            <span aria-hidden="true" className="inline-block rtl:rotate-180">
              ←
            </span>
            {t(l, "editor.back")}
          </Link>
          <input
            aria-label="Title"
            value={record.title}
            onChange={(e) =>
              setRecord((prev) => (prev ? { ...prev, title: e.target.value } : prev))
            }
            className="min-w-0 flex-1 basis-36 rounded-md border border-transparent bg-transparent px-2 py-1 font-display text-lg font-semibold outline-none hover:border-line focus:border-line focus:bg-white"
          />
          {saveLabel ? (
            <span
              role="status"
              aria-live="polite"
              className={cx(
                "inline-flex items-center gap-1.5 text-xs",
                saveState === "error" ? "text-red-700" : "text-ink-soft",
              )}
            >
              <span
                aria-hidden="true"
                className={cx(
                  "h-1.5 w-1.5 rounded-full",
                  saveState === "error"
                    ? "bg-red-600"
                    : saveState === "saved"
                      ? "bg-emerald-600"
                      : "bg-amber-500",
                )}
              />
              {saveLabel}
            </span>
          ) : null}

          <div className="ms-auto flex flex-wrap items-center gap-1.5">
            {exporting ? (
              <span className="text-xs text-ink-soft">{t(l, "editor.exporting")}</span>
            ) : null}
            <Button
              size="sm"
              variant="secondary"
              onClick={() => exportAs("pdf")}
              disabled={exporting !== null}
            >
              {t(l, "editor.exportPdf")}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => exportAs("docx")}
              disabled={exporting !== null}
            >
              {t(l, "editor.exportDocx")}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => exportAs("txt")}
              disabled={exporting !== null}
            >
              {t(l, "editor.exportTxt")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={printResume}
              disabled={exporting !== null}
            >
              {t(l, "editor.print")}
            </Button>
          </div>
        </div>
        {exportError ? (
          <div className="mx-auto max-w-[1500px] px-4 pb-2 sm:px-6">
            <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">
              {exportError}
            </p>
          </div>
        ) : null}
        {localMode ? (
          <div className="mx-auto max-w-[1500px] px-4 pb-2 sm:px-6">
            <p className="rounded-md bg-amber-50 px-3 py-1.5 text-[11px] text-amber-900">
              {t(l, "dashboard.localMode")}
            </p>
          </div>
        ) : null}
      </div>

      <StepRail
        items={railItems}
        activeId={activeStep?.id ?? null}
        onSelect={selectStep}
        locale={l}
      />

      {/* Mobile view switch */}
      <div className="border-b border-line bg-paper px-4 py-2 lg:hidden">
        <div className="inline-flex rounded-lg border border-line bg-white p-0.5">
          {(["edit", "preview"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setView(mode)}
              aria-pressed={view === mode}
              className={cx(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                view === mode ? "bg-ink text-white" : "text-ink-soft",
              )}
            >
              {t(l, mode === "edit" ? "editor.document" : "editor.preview")}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto grid max-w-[1500px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,500px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
        {/* ------------------------------ Step form ------------------------ */}
        <aside
          className={cx("min-w-0", view === "preview" && "hidden lg:block")}
        >
          <div ref={panelRef} className="grid scroll-mt-48 gap-3 lg:scroll-mt-36">
            <Card className="p-4 sm:p-5">
              <form
                id="editor-step-form"
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  handleNext();
                }}
              >
                {renderStep()}
              </form>
            </Card>

            <div className="sticky bottom-0 z-10 rounded-xl border border-line bg-white/95 p-3 shadow-sm backdrop-blur">
              {showSummaryError ? (
                <p
                  role="alert"
                  className="mb-2.5 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  {t(l, "editor.fixErrors")}
                </p>
              ) : null}
              <div className="flex items-center justify-between gap-2">
                <Button
                  variant="secondary"
                  onClick={handleBack}
                  disabled={activeIndex === 0}
                >
                  {t(l, "common.back")}
                </Button>
                <span className="text-xs text-ink-soft" aria-live="polite">
                  {t(l, "editor.stepOf", {
                    current: activeIndex + 1,
                    total: steps.length,
                  })}
                </span>
                <Button type="submit" form="editor-step-form">
                  {activeIndex === steps.length - 1
                    ? t(l, "editor.finish")
                    : t(l, "editor.next")}
                </Button>
              </div>
            </div>
          </div>
        </aside>

        {/* ------------------------------ Preview -------------------------- */}
        <section className={cx("min-w-0", view === "edit" && "hidden lg:block")}>
          <div className="lg:sticky lg:top-[7.25rem]">
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className="text-sm font-semibold">{t(l, "editor.preview")}</h2>
              <span className="rounded-full border border-line bg-white px-2 py-0.5 text-[11px] text-ink-soft">
                {t(l, "editor.pages", { count: pages })}
              </span>
              {pages > 1 ? (
                <p className="text-xs text-accent">
                  {t(l, "editor.overflowWarning", { count: pages })}
                </p>
              ) : null}
            </div>
            <PreviewPane
              doc={doc}
              locale={currentRecord.locale}
              templateId={record.templateId}
              onPagesChange={handlePages}
            />
          </div>
        </section>
      </div>
    </>
  );
}
