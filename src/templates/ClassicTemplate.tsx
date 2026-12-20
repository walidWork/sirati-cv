import { ContactLine, pageAttrs, ResumeBody, type TemplateProps } from "./primitives";

/**
 * Classic — serif type, ruled uppercase headings, dates in a left gutter.
 * Mirrors the reference CV (Lukgaf July 2024) without its broken text layer.
 */
export function ClassicTemplate({ doc, locale }: TemplateProps) {
  return (
    <div {...pageAttrs("classic", doc, locale)}>
      <header className="cv-header">
        <h1 className="cv-name">{doc.personal.fullName.trim()}</h1>
        {doc.personal.headline.trim() ? (
          <p className="cv-headline">{doc.personal.headline.trim()}</p>
        ) : null}
        <ContactLine personal={doc.personal} />
      </header>
      <ResumeBody doc={doc} locale={locale} variant="gutter" />
    </div>
  );
}
