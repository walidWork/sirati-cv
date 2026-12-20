import { ContactLine, pageAttrs, ResumeBody, type TemplateProps } from "./primitives";

/**
 * Modern — sans-serif, accent-coloured rule in the header and on section
 * titles, generous spacing. Still single-column.
 */
export function ModernTemplate({ doc, locale }: TemplateProps) {
  return (
    <div {...pageAttrs("modern", doc, locale)}>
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
