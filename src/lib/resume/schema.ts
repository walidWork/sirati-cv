import { z } from "zod";

import { LOCALES } from "@/lib/i18n/config";

export const PAPER_SIZES = ["a4", "letter"] as const;
export type PaperSize = (typeof PAPER_SIZES)[number];

export const TEMPLATE_IDS = ["classic", "compact", "modern"] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export const SECTION_TYPES = [
  "experience",
  "education",
  "projects",
  "skills",
  "languages",
  "certifications",
  "publications",
  "awards",
  "volunteering",
  "interests",
  "custom",
] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

export const SECTION_LAYOUTS = ["entries", "inline", "tags"] as const;
export type SectionLayout = (typeof SECTION_LAYOUTS)[number];

export const LINK_KINDS = [
  "linkedin",
  "github",
  "website",
  "scholar",
  "portfolio",
  "other",
] as const;
export type LinkKind = (typeof LINK_KINDS)[number];

export const DATE_STYLES = ["numeric", "month-year"] as const;
export type DateStyle = (typeof DATE_STYLES)[number];

export const SECTION_PRESETS = ["student", "junior", "academic"] as const;
export type SectionPreset = (typeof SECTION_PRESETS)[number];

/** `YYYY` or `YYYY-MM`, or empty. Stored as data, formatted at render time. */
export const DATE_PATTERN = /^\d{4}(-(0[1-9]|1[0-2]))?$/;

const dateString = z
  .string()
  .max(7)
  .refine((value) => value === "" || DATE_PATTERN.test(value), {
    message: "Expected YYYY or YYYY-MM",
  });

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const linkSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().max(80),
  url: z.string().max(500),
  kind: z.enum(LINK_KINDS),
});
export type ResumeLink = z.infer<typeof linkSchema>;

/**
 * One item shape for every section type. Which fields are shown depends on
 * the section's type (see SECTION_META), which keeps the editor, the
 * templates and all exporters working off a single model.
 */
export const itemSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().max(200),
  subtitle: z.string().max(200),
  organization: z.string().max(200),
  location: z.string().max(120),
  start: dateString,
  end: dateString,
  current: z.boolean(),
  summary: z.string().max(2000),
  bullets: z.array(z.string().max(600)).max(20),
  tags: z.array(z.string().max(60)).max(40),
  url: z.string().max(500),
});
export type ResumeItem = z.infer<typeof itemSchema>;

export const sectionSchema = z.object({
  id: z.string().min(1).max(64),
  type: z.enum(SECTION_TYPES),
  title: z.string().max(120),
  visible: z.boolean(),
  layout: z.enum(SECTION_LAYOUTS),
  items: z.array(itemSchema).max(60),
});
export type ResumeSection = z.infer<typeof sectionSchema>;

export const personalSchema = z.object({
  fullName: z.string().max(120),
  headline: z.string().max(160),
  email: z.string().max(200),
  phone: z.string().max(60),
  city: z.string().max(120),
  country: z.string().max(120),
  links: z.array(linkSchema).max(6),
});
export type ResumePersonal = z.infer<typeof personalSchema>;

export const settingsSchema = z.object({
  paper: z.enum(PAPER_SIZES),
  accent: hexColor,
  fontScale: z.number().min(0.85).max(1.15),
  showPhoto: z.boolean(),
  dateStyle: z.enum(DATE_STYLES),
});
export type ResumeSettings = z.infer<typeof settingsSchema>;

export const resumeDocumentSchema = z.object({
  personal: personalSchema,
  summary: z.string().max(1200),
  sections: z.array(sectionSchema).max(20),
  settings: settingsSchema,
});
export type ResumeDocument = z.infer<typeof resumeDocumentSchema>;

export const localeSchema = z.enum(LOCALES);

/** Row shape used by the repository layer (camelCase, DB-agnostic). */
export const resumeRecordSchema = z.object({
  id: z.string().min(1),
  title: z.string().max(160),
  locale: localeSchema,
  templateId: z.enum(TEMPLATE_IDS),
  document: resumeDocumentSchema,
  schemaVersion: z.number().int().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ResumeRecord = z.infer<typeof resumeRecordSchema>;

export type ResumeSummary = Pick<
  ResumeRecord,
  "id" | "title" | "locale" | "templateId" | "updatedAt"
>;

export const SCHEMA_VERSION = 1;

/** Payload accepted by the export endpoints. */
export const exportRequestSchema = z.object({
  title: z.string().max(160).optional(),
  locale: localeSchema,
  templateId: z.enum(TEMPLATE_IDS),
  document: resumeDocumentSchema,
});
export type ExportRequest = z.infer<typeof exportRequestSchema>;

/**
 * Parses an untrusted document, falling back to `null` instead of throwing.
 * Used at every boundary: DB reads, localStorage, HTTP bodies.
 */
export function parseDocument(value: unknown): ResumeDocument | null {
  const result = resumeDocumentSchema.safeParse(value);
  return result.success ? result.data : null;
}
