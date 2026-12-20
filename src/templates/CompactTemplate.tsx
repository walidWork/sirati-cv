import { ContactLine, pageAttrs, ResumeBody, type TemplateProps } from "./primitives";

/**
 * Compact — sans-serif, tight spacing, dates floated inline. Built so a
 * student profile with education, projects and skills fits on one page.
 */
export function CompactTemplate({ doc, locale }: TemplateProps) {
  return (
    <div {...pageAttrs("compact", doc, locale)}>
      <header className="cv-header">
        <h1 className="cv-name">{doc.personal.fullName.trim()}</h1>
        {doc.personal.headline.trim() ? (
          <p className="cv-headline">{doc.personal.headline.trim()}</p>
        ) : null}
        <ContactLine personal={doc.personal} />
      </header>
      <ResumeBody doc={doc} locale={locale} variant="inline" />
    </div>
  );
}
