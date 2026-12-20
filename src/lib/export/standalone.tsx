// Next's server-components layer aliases the legacy `react-dom/server` entry to
// a module whose renderToString/renderToStaticMarkup throw. The `.edge` entry is
// not aliased and exposes a synchronous static-markup renderer that is pure JS
// and runs fine in the Node route handlers that build export HTML.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server.edge";

import { LOCALE_DIR, type Locale } from "@/lib/i18n/config";
import type { ResumeDocument, TemplateId } from "@/lib/resume/schema";
import { TEMPLATES } from "@/templates/registry";
import {
  PRINT_CSS,
  pageCss,
  RESUME_CSS,
  resumeFontFacesCss,
  resumeFontGroupsFor,
} from "@/templates/resumeStyles";

const fontDataUrls = new Map<string, string>();

/** Same TTF files the preview loads from `/fonts/*`, inlined as data URLs. */
function fontDataUrl(fileName: string): string {
  const cached = fontDataUrls.get(fileName);
  if (cached) return cached;
  const bytes = readFileSync(join(process.cwd(), "public", "fonts", fileName));
  const url = `data:font/ttf;base64,${bytes.toString("base64")}`;
  fontDataUrls.set(fileName, url);
  return url;
}

export type RenderInput = {
  doc: ResumeDocument;
  locale: Locale;
  templateId: TemplateId;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** Just the resume markup (the `.cv-page` element). */
export function renderResumeMarkup({ doc, locale, templateId }: RenderInput): string {
  const { Component } = TEMPLATES[templateId];
  return renderToStaticMarkup(<Component doc={doc} locale={locale} />);
}

/**
 * A complete, self-contained HTML document: the same markup as the in-app
 * preview, the same stylesheet string, the fonts that template/direction
 * needs inlined as base64, plus the `@page` rule for the chosen paper size.
 * This is what the PDF exporter renders and what the "print" tab loads.
 */
export function renderStandaloneHtml(input: RenderInput): string {
  const { doc, locale, templateId } = input;
  const markup = renderResumeMarkup(input);
  const title = doc.personal.fullName.trim() || "CV";
  const dir = LOCALE_DIR[locale];
  const fontCss = resumeFontFacesCss(fontDataUrl, resumeFontGroupsFor(dir, templateId));

  const shell = String.raw`
html, body { margin: 0; padding: 0; background: #ffffff; }
body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
@media screen {
  body { background: #e5e7eb; padding: 16px 0; }
  .cv-page { margin: 0 auto; box-shadow: 0 2px 14px rgba(15, 23, 42, 0.18); }
}`;

  return `<!doctype html>
<html lang="${locale}" dir="${dir}">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)} — CV</title>
<style>${fontCss}
${RESUME_CSS}${pageCss(doc.settings.paper, templateId)}${PRINT_CSS}${shell}</style>
</head>
<body>${markup}</body>
</html>`;
}
