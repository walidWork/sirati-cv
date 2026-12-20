/**
 * The resume stylesheet.
 *
 * This exact string is injected into the app layout AND inlined into the
 * standalone HTML handed to WeasyPrint for PDF export. One stylesheet, two
 * renderers: that is how preview/export parity is kept honest. Layout uses
 * only features both engines implement identically (float gutters, inline
 * flow, physical direction selectors) — see comments below.
 *
 * Plain CSS (not Tailwind utilities) on purpose — Tailwind cannot be inlined
 * into a standalone document without a build step.
 */
import type { PaperSize, TemplateId } from "@/lib/resume/schema";

/**
 * Fonts bundled under `public/fonts` (subset TTFs, OFL-licensed — see
 * `public/fonts/OFL.txt`). The preview loads them from `/fonts/*`, the
 * standalone export HTML inlines the same files as base64 data URLs, so the
 * browser preview and the PDF use byte-identical outlines and metrics.
 */
export type ResumeFontGroup = "serif" | "sans" | "modern" | "naskh" | "arabicSans";

const RESUME_FONT_FILES: Record<
  ResumeFontGroup,
  { family: string; regular: string; bold: string }
> = {
  serif: { family: "Sirati Serif", regular: "tinos-regular.ttf", bold: "tinos-bold.ttf" },
  sans: { family: "Sirati Sans", regular: "arimo-regular.ttf", bold: "arimo-bold.ttf" },
  modern: { family: "Sirati Modern", regular: "inter-regular.ttf", bold: "inter-bold.ttf" },
  naskh: { family: "Sirati Naskh", regular: "amiri-regular.ttf", bold: "amiri-bold.ttf" },
  arabicSans: {
    family: "Sirati Arabic Sans",
    regular: "tajawal-regular.ttf",
    bold: "tajawal-bold.ttf",
  },
};

export const ALL_RESUME_FONT_GROUPS: readonly ResumeFontGroup[] = [
  "serif",
  "sans",
  "modern",
  "naskh",
  "arabicSans",
];

/** Only the families that the chosen template + direction actually reference. */
export function resumeFontGroupsFor(
  dir: "ltr" | "rtl",
  templateId: TemplateId,
): ResumeFontGroup[] {
  if (dir === "ltr") {
    if (templateId === "classic") return ["serif"];
    if (templateId === "compact") return ["sans"];
    return ["modern"];
  }
  return templateId === "classic" ? ["naskh", "serif"] : ["arabicSans", "sans"];
}

/**
 * Builds `@font-face` rules. `srcFor` maps a file name to a URL: `/fonts/…`
 * inside the app, a `data:font/ttf;base64,…` URI in the standalone HTML.
 */
export function resumeFontFacesCss(
  srcFor: (fileName: string) => string,
  groups: readonly ResumeFontGroup[] = ALL_RESUME_FONT_GROUPS,
): string {
  return groups
    .map((group) => {
      const { family, regular, bold } = RESUME_FONT_FILES[group];
      const face = (weight: number, file: string) =>
        `@font-face{font-family:"${family}";src:url("${srcFor(file)}") format("truetype");font-weight:${weight};font-style:normal;font-display:swap;}`;
      return `${face(400, regular)}\n${face(700, bold)}`;
    })
    .join("\n");
}

/** Used by the app layout (preview, print view, template thumbnails). */
export const RESUME_FONT_FACES = resumeFontFacesCss((file) => `/fonts/${file}`);

export const RESUME_CSS = String.raw`
.cv-page {
  --cv-accent: #1f2937;
  --cv-scale: 1;
  --cv-date-col: 30mm;
  --cv-date-gap: 4mm;
  --cv-font: "Sirati Serif", "Liberation Serif", "Times New Roman", serif;
  --cv-ink: #111827;
  --cv-muted: #4b5563;
  --cv-rule: #111827;
  box-sizing: border-box;
  width: 210mm;
  min-height: 297mm;
  padding: 15mm 17mm;
  background: #ffffff;
  color: var(--cv-ink);
  font-family: var(--cv-font);
  font-size: calc(10.5pt * var(--cv-scale));
  line-height: 1.42;
  hyphens: manual;
  overflow-wrap: break-word;
  text-align: start;
  -webkit-font-smoothing: antialiased;
  print-color-adjust: exact;
  -webkit-print-color-adjust: exact;
}
.cv-page[data-paper="letter"] { width: 215.9mm; min-height: 279.4mm; }
.cv-page *, .cv-page *::before, .cv-page *::after { box-sizing: border-box; }
.cv-page h1, .cv-page h2, .cv-page h3, .cv-page p, .cv-page ul, .cv-page li { margin: 0; padding: 0; }
.cv-page ul { list-style: none; }

/* --- Arabic: no letter-spacing (it breaks joining), looser leading, Arabic stack --- */
[dir="rtl"] .cv-page {
  --cv-font: "Sirati Naskh", "Sirati Serif", "Traditional Arabic", "Times New Roman", serif;
  line-height: 1.62;
  /* Keep the PDF text layer 1:1: ligature substitutions that merge several
     letters into one glyph (lam-alef, Allah, lam-khah, ...) make PDF
     extraction reorder or garble those words. Letter joining (init/medi/fina)
     is unaffected; every glyph keeps a single base-letter Unicode mapping. */
  font-feature-settings: "rlig" 0, "liga" 0, "clig" 0, "dlig" 0, "calt" 0;
}
[dir="rtl"] .cv-page--compact,
[dir="rtl"] .cv-page--modern {
  --cv-font: "Sirati Arabic Sans", "Sirati Sans", "Segoe UI", Tahoma, Arial, sans-serif;
  line-height: 1.58;
}
[dir="rtl"] .cv-page .cv-name,
[dir="rtl"] .cv-page .cv-section__title { letter-spacing: 0; }
[dir="rtl"] .cv-page .cv-section__title { text-transform: none; }

/* --- LTR isolation: keeps dates, phones and URLs from flipping in RTL --- */
.cv-dates, .cv-ltr {
  direction: ltr;
  unicode-bidi: isolate;
}
.cv-dates { font-variant-numeric: tabular-nums; white-space: nowrap; }
/* Date-gutter cells are a fixed width, so long ranges ("09/2023 – Aujourd'hui") wrap instead of colliding with the entry. */
.cv-dates.cv-entry__dates { white-space: normal; }
[dir="rtl"] .cv-page .cv-dates { text-align: right; }

/* --- Header --- */
.cv-header { margin-bottom: 1mm; }
.cv-name {
  font-size: calc(23pt * var(--cv-scale));
  line-height: 1.12;
  font-weight: 700;
  letter-spacing: 0.005em;
}
.cv-headline {
  margin-top: 1.2mm;
  font-size: calc(11pt * var(--cv-scale));
  color: var(--cv-muted);
}
/* Inline-block flow (not flex) so Chromium and WeasyPrint wrap identically. */
.cv-contact {
  margin-top: 2.4mm;
  font-size: calc(9.4pt * var(--cv-scale));
  line-height: 1.55;
  color: var(--cv-muted);
}
.cv-contact__item { display: inline; white-space: nowrap; }
.cv-contact__item + .cv-contact__item::before {
  content: "·";
  color: #9ca3af;
  margin-inline: 0.7mm;
}
.cv-contact a { color: inherit; text-decoration: none; }

/* --- Sections --- */
.cv-section { margin-top: 4.6mm; }
.cv-section__title {
  font-size: calc(10.2pt * var(--cv-scale));
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--cv-rule);
  border-bottom: 0.75pt solid var(--cv-rule);
  padding-bottom: 1.1mm;
  margin-bottom: 2.2mm;
  break-after: avoid;
}
.cv-summary { margin-top: 3.2mm; }
.cv-summary__text { max-width: 100%; }

/* --- Entries (gutter variant: dates in their own column at the start side) ---
   Flex row, no grid/float/absolute positioning: Chromium and WeasyPrint agree
   on it in LTR and RTL, and the PDF text stream stays in DOM order (floats
   are painted before normal flow, which would put every date at the top of
   the extracted text). */
.cv-entry {
  display: flex;
  align-items: flex-start;
  gap: var(--cv-date-gap);
  break-inside: avoid;
}
.cv-entry + .cv-entry { margin-top: 2.6mm; }
.cv-entry__dates {
  flex: 0 0 var(--cv-date-col);
  width: var(--cv-date-col);
  font-size: calc(9.2pt * var(--cv-scale));
  color: var(--cv-muted);
  padding-top: 0.35mm;
  text-align: start;
}
.cv-entry__main { flex: 1 1 0; min-width: 0; }
.cv-entry__head { line-height: 1.3; }
.cv-entry__title { font-weight: 700; }
.cv-entry__subtitle { color: var(--cv-muted); font-style: italic; }
.cv-entry__org { margin-top: 0.3mm; }
.cv-entry__meta { color: var(--cv-muted); }
.cv-entry__summary { margin-top: 0.8mm; }
.cv-entry__link {
  margin-top: 0.6mm;
  font-size: calc(9.2pt * var(--cv-scale));
  color: var(--cv-muted);
  overflow-wrap: anywhere;
}
/* Compact template: date at the inline-end side of the first line. */
.cv-entry--inline { display: block; }
.cv-entry--inline .cv-entry__dates { display: none; }
.cv-entry--inline .cv-entry__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 3mm;
}
.cv-entry__heading { min-width: 0; }
.cv-entry__head-dates {
  flex: none;
  font-size: calc(9.2pt * var(--cv-scale));
  color: var(--cv-muted);
  font-weight: 400;
}

/* --- Bullets ---
   A text bullet + hanging indent instead of an absolutely positioned dot:
   no positioned boxes, so entries stay in natural (DOM) paint order. */
.cv-bullets { margin-top: 1mm; }
.cv-bullets li {
  padding-inline-start: 4.2mm;
  text-indent: -4.2mm;
  margin-top: 0.55mm;
}
.cv-bullets li::before {
  content: "•";
  display: inline-block;
  width: 4.2mm;
  text-indent: 0;
  color: var(--cv-ink);
}

/* --- Tags ---
   Inline flow with real spaces between tags: wraps identically in both
   renderers and keeps RTL tag order logical in the PDF text stream. */
.cv-tags { line-height: 1.6; }
.cv-tag {
  display: inline;
  white-space: nowrap;
  border: 0.5pt solid #c7ccd4;
  border-radius: 1.1mm;
  padding: 0.25mm 1.9mm;
  margin-inline: 0.35mm;
  font-size: calc(9.4pt * var(--cv-scale));
}

/* --- Inline list (languages) --- */
.cv-inline-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.9mm 7mm;
}
.cv-inline-item { break-inside: avoid; }
.cv-inline-item__title { font-weight: 700; }
.cv-inline-item__sub { color: var(--cv-muted); }
.cv-inline-item__sub::before { content: " — "; color: var(--cv-muted); font-weight: 400; }

/* --- Empty preview placeholder --- */
.cv-placeholder { color: #9ca3af; font-style: italic; }

/* ======================================================================
   Template: Classic — serif, ruled headings, date gutter
   ====================================================================== */
.cv-page--classic .cv-header { text-align: start; }

/* ======================================================================
   Template: Compact — sans, tight, inline dates, borderless tags
   ====================================================================== */
.cv-page--compact {
  --cv-font: "Sirati Sans", "Liberation Sans", Arial, sans-serif;
  padding: 12mm 14mm;
  font-size: calc(9.7pt * var(--cv-scale));
  line-height: 1.33;
  --cv-ink: #111827;
  --cv-muted: #4b5563;
}
.cv-page--compact .cv-name { font-size: calc(19pt * var(--cv-scale)); letter-spacing: -0.01em; }
.cv-page--compact .cv-headline { font-size: calc(10.2pt * var(--cv-scale)); margin-top: 0.8mm; }
.cv-page--compact .cv-contact { margin-top: 1.6mm; font-size: calc(8.9pt * var(--cv-scale)); }
.cv-page--compact .cv-section { margin-top: 3.4mm; }
.cv-page--compact .cv-section__title {
  font-size: calc(9.1pt * var(--cv-scale));
  letter-spacing: 0.11em;
  border-bottom: none;
  padding-bottom: 0;
  margin-bottom: 1.3mm;
  color: var(--cv-accent);
}
.cv-page--compact .cv-entry + .cv-entry { margin-top: 2mm; }
.cv-page--compact .cv-entry__dates,
.cv-page--compact .cv-entry__link { font-size: calc(8.7pt * var(--cv-scale)); }
.cv-page--compact .cv-bullets { margin-top: 0.6mm; }
.cv-page--compact .cv-bullets li {
  margin-top: 0.3mm;
  padding-inline-start: 3.8mm;
  text-indent: -3.8mm;
}
.cv-page--compact .cv-bullets li::before { width: 3.8mm; }
.cv-page--compact .cv-tags { line-height: 1.45; }
.cv-page--compact .cv-tag {
  border: none;
  border-radius: 0;
  padding: 0;
  margin-inline: 0;
  font-size: inherit;
}
.cv-page--compact .cv-tag + .cv-tag::before { content: "·"; margin-inline: 0.6mm; color: #9ca3af; }
.cv-page--compact .cv-inline-list { gap: 0.5mm 7mm; }

/* ======================================================================
   Template: Modern — sans, accent rules, generous spacing
   ====================================================================== */
.cv-page--modern {
  --cv-font: "Sirati Modern", "Sirati Sans", "Helvetica Neue", Arial, sans-serif;
  padding: 16mm 18mm;
  font-size: calc(10.2pt * var(--cv-scale));
  line-height: 1.46;
}
.cv-page--modern .cv-header {
  border-bottom: 1.4pt solid var(--cv-accent);
  padding-bottom: 4mm;
  margin-bottom: 0.6mm;
}
.cv-page--modern .cv-name { font-size: calc(26pt * var(--cv-scale)); letter-spacing: -0.015em; font-weight: 750; }
.cv-page--modern .cv-headline { color: var(--cv-accent); font-size: calc(11.4pt * var(--cv-scale)); font-weight: 500; }
.cv-page--modern .cv-section { margin-top: 5.4mm; }
.cv-page--modern .cv-section__title {
  color: var(--cv-accent);
  border-bottom: none;
  border-inline-start: 1.1mm solid var(--cv-accent);
  padding-inline-start: 2.2mm;
  padding-bottom: 0;
  margin-bottom: 2.4mm;
  font-size: calc(9.9pt * var(--cv-scale));
  letter-spacing: 0.1em;
}
.cv-page--modern .cv-entry + .cv-entry { margin-top: 3.2mm; }
.cv-page--modern .cv-tag {
  border: none;
  background: var(--cv-accent-soft, #eef0f3);
  border-radius: 1mm;
  padding: 0.35mm 2.1mm;
}
.cv-page--modern .cv-bullets li::before { color: var(--cv-accent); }
`;

/** Page margins per template. Must match `.cv-page` padding above. */
export const PAGE_MARGINS: Record<TemplateId, { top: number; side: number }> = {
  classic: { top: 15, side: 17 },
  compact: { top: 12, side: 14 },
  modern: { top: 16, side: 18 },
};

/**
 * `@page` rules cannot be scoped by a selector, so they are emitted per
 * document, paper size and template. In print the `@page` margin replaces the
 * on-screen padding, which is what gives pages 2+ a proper top margin.
 */
export function pageCss(paper: PaperSize, templateId: TemplateId): string {
  const size = paper === "letter" ? "letter" : "A4";
  const { top, side } = PAGE_MARGINS[templateId];
  return `@page { size: ${size}; margin: ${top}mm ${side}mm; }`;
}

/** Print rules shared by the print view and the standalone export HTML. */
export const PRINT_CSS = String.raw`
@media print {
  html, body { background: #ffffff !important; margin: 0 !important; padding: 0 !important; }
  .cv-page {
    box-shadow: none !important;
    margin: 0 !important;
    width: auto !important;
    min-height: 0 !important;
    padding: 0 !important;
  }
  .cv-page[data-paper] { width: auto !important; min-height: 0 !important; }
  .cv-entry, .cv-tags, .cv-inline-item, .cv-tag { break-inside: avoid; }
  .cv-section__title { break-after: avoid; }
  .print-toolbar { display: none !important; }
}
`;
