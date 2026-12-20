import type { Locale } from "@/lib/i18n/config";
import { t, type MessageKey } from "@/lib/i18n/dictionaries";
import { SECTION_META } from "@/lib/resume/presets";
import type {
  ResumeDocument,
  ResumeItem,
  ResumePersonal,
  ResumeSection,
  SectionType,
} from "@/lib/resume/schema";

/**
 * The editor is a step-by-step form. Steps are derived from the document:
 *   personal → summary → education → experience → projects → skills →
 *   languages → any other sections in document order → design.
 *
 * Core sections keep a fixed step position even when they are reordered in
 * the document (reordering only changes the order on the CV). If a core
 * section has been deleted, its step stays visible with an "add" action.
 */
export const CORE_SECTION_STEPS: readonly SectionType[] = [
  "education",
  "experience",
  "projects",
  "skills",
  "languages",
];

export type EditorStep =
  | { kind: "personal"; id: "personal" }
  | { kind: "summary"; id: "summary" }
  | { kind: "section"; id: string; sectionType: SectionType; sectionId: string | null }
  | { kind: "design"; id: "design" };

/** Validation errors keyed by control id, values are dictionary keys. */
export type FieldErrors = Record<string, MessageKey>;

export type StepStatus = "complete" | "empty" | "error" | "neutral";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Accepts https://example.com/path and bare linkedin.com/in/name.
const URL_RE = /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(:\d{1,5})?([/?#][^\s]*)?$/i;
const PHONE_RE = /^\+?\d{6,15}$/;

export function isValidUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value || /\s/.test(value)) return false;
  return URL_RE.test(value);
}

export function isValidPhone(raw: string): boolean {
  const digits = raw.trim().replace(/[\s().-]/g, "");
  return PHONE_RE.test(digits);
}

export function buildSteps(doc: ResumeDocument): EditorStep[] {
  const steps: EditorStep[] = [
    { kind: "personal", id: "personal" },
    { kind: "summary", id: "summary" },
  ];

  const used = new Set<string>();
  for (const type of CORE_SECTION_STEPS) {
    const section = doc.sections.find((candidate) => candidate.type === type);
    if (section) {
      used.add(section.id);
      steps.push({
        kind: "section",
        id: section.id,
        sectionType: type,
        sectionId: section.id,
      });
    } else {
      steps.push({
        kind: "section",
        id: `missing:${type}`,
        sectionType: type,
        sectionId: null,
      });
    }
  }

  for (const section of doc.sections) {
    if (used.has(section.id)) continue;
    steps.push({
      kind: "section",
      id: section.id,
      sectionType: section.type,
      sectionId: section.id,
    });
  }

  steps.push({ kind: "design", id: "design" });
  return steps;
}

export function stepSection(
  step: EditorStep,
  doc: ResumeDocument,
): ResumeSection | null {
  if (step.kind !== "section" || !step.sectionId) return null;
  return doc.sections.find((section) => section.id === step.sectionId) ?? null;
}

export function itemHasContent(item: ResumeItem): boolean {
  return Boolean(
    item.title.trim() ||
      item.subtitle.trim() ||
      item.organization.trim() ||
      item.location.trim() ||
      item.start ||
      item.end ||
      item.current ||
      item.summary.trim() ||
      item.bullets.some((bullet) => bullet.trim()) ||
      item.tags.some((tag) => tag.trim()) ||
      item.url.trim(),
  );
}

export function sectionHasContent(section: ResumeSection): boolean {
  return section.items.some(itemHasContent);
}

export function validatePersonal(personal: ResumePersonal): FieldErrors {
  const errors: FieldErrors = {};

  if (personal.fullName.trim().length < 2) {
    errors.fullName = "validation.name";
  }

  const email = personal.email.trim();
  if (!email) {
    errors.email = "validation.required";
  } else if (!EMAIL_RE.test(email)) {
    errors.email = "validation.email";
  }

  if (personal.phone.trim() && !isValidPhone(personal.phone)) {
    errors.phone = "validation.phone";
  }

  for (const link of personal.links) {
    const url = link.url.trim();
    const label = link.label.trim();
    if (!url && !label) continue;
    if (!url || !isValidUrl(url)) {
      errors[`link:${link.id}:url`] = "validation.url";
    }
  }

  return errors;
}

export function validateSection(section: ResumeSection): FieldErrors {
  const errors: FieldErrors = {};
  const meta = SECTION_META[section.type];

  if (!section.title.trim()) {
    errors["section:title"] = "validation.required";
  }

  for (const item of section.items) {
    // Untouched blank entries (every preset ships with one) never block.
    if (!itemHasContent(item)) continue;

    if (meta.layout === "tags") {
      if (item.tags.length === 0) {
        errors[`item:${item.id}:tags`] = "validation.tagsRequired";
      }
      continue;
    }

    if (!item.title.trim()) {
      errors[`item:${item.id}:title`] = "validation.required";
    }

    if (meta.fields.includes("dates") && !item.current) {
      if (!item.start && item.end) {
        errors[`item:${item.id}:dates`] = "validation.dateStart";
      } else if (item.start && item.end && item.end < item.start) {
        errors[`item:${item.id}:dates`] = "validation.dateOrder";
      }
    }

    if (item.url.trim() && !isValidUrl(item.url)) {
      errors[`item:${item.id}:url`] = "validation.url";
    }
  }

  return errors;
}

export function validateStep(step: EditorStep, doc: ResumeDocument): FieldErrors {
  switch (step.kind) {
    case "personal":
      return validatePersonal(doc.personal);
    case "section": {
      const section = stepSection(step, doc);
      return section ? validateSection(section) : {};
    }
    case "summary":
    case "design":
      return {};
  }
}

export function stepStatus(
  step: EditorStep,
  doc: ResumeDocument,
  errors: FieldErrors,
  attempted = false,
): StepStatus {
  if (Object.keys(errors).length > 0) {
    // A brand-new CV has no name or email yet. Show that step as "not started"
    // (neutral dot) until the user has typed something or tried to continue,
    // so the rail does not open on a red error for a fresh CV.
    const personal = doc.personal;
    const blank =
      !personal.fullName.trim() &&
      !personal.headline.trim() &&
      !personal.email.trim() &&
      !personal.phone.trim() &&
      !personal.city.trim() &&
      !personal.country.trim() &&
      personal.links.length === 0;
    if (step.kind === "personal" && !attempted && blank) return "empty";
    return "error";
  }
  switch (step.kind) {
    case "design":
      return "neutral";
    case "personal":
      return doc.personal.fullName.trim().length >= 2 ? "complete" : "empty";
    case "summary":
      return doc.summary.trim() ? "complete" : "empty";
    case "section": {
      const section = stepSection(step, doc);
      return section && sectionHasContent(section) ? "complete" : "empty";
    }
  }
}

export function stepLabel(
  step: EditorStep,
  doc: ResumeDocument,
  contentLocale: Locale,
  uiLocale: Locale,
): string {
  switch (step.kind) {
    case "personal":
      return t(uiLocale, "editor.personal");
    case "summary":
      return t(uiLocale, "editor.summary");
    case "design":
      return t(uiLocale, "editor.design");
    case "section": {
      const title = stepSection(step, doc)?.title.trim();
      return title || SECTION_META[step.sectionType].titles[contentLocale];
    }
  }
}
