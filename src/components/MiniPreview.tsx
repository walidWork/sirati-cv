import { cx } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import type { ResumeDocument, TemplateId } from "@/lib/resume/schema";
import { TEMPLATES } from "@/templates/registry";

/**
 * Static, scaled-down rendering of a real template. Server component: no JS,
 * same markup and stylesheet as the editor preview and the PDF export. The
 * frame is an A4-proportioned container query; `.mini-preview__inner` in
 * globals.css scales the 210mm-wide page to the frame width, so the thumbnail
 * fits any column without cropping or runtime measurement.
 */
export function MiniPreview({
  doc,
  locale,
  templateId,
  className,
}: {
  doc: ResumeDocument;
  locale: Locale;
  templateId: TemplateId;
  className?: string;
}) {
  const { Component } = TEMPLATES[templateId];
  return (
    <div
      className={cx(
        "mini-preview relative aspect-[210/297] overflow-hidden rounded-lg border border-line bg-white",
        className,
      )}
      aria-hidden="true"
    >
      <div className="mini-preview__inner pointer-events-none absolute top-0 left-0 w-max origin-top-left select-none">
        <Component doc={doc} locale={locale} />
      </div>
    </div>
  );
}

/** Sample document tuned for a specific template (accent colour). */
export function previewDocument(
  sample: ResumeDocument,
  templateId: TemplateId,
): ResumeDocument {
  return {
    ...sample,
    settings: {
      ...sample.settings,
      accent: TEMPLATES[templateId].defaultAccent,
    },
  };
}
