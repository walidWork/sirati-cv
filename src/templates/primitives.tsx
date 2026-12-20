import { Fragment, type CSSProperties, type ReactNode } from "react";

import { LOCALE_DIR, type Locale } from "@/lib/i18n/config";
import { formatRange } from "@/lib/resume/format";
import type {
  DateStyle,
  ResumeDocument,
  ResumeItem,
  ResumePersonal,
  ResumeSection,
  TemplateId,
} from "@/lib/resume/schema";

export type EntryVariant = "gutter" | "inline";

export type TemplateProps = {
  doc: ResumeDocument;
  locale: Locale;
};

/** Adds a scheme when missing, for clickable links in PDF/DOCX. */
export function toHref(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  return /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

/** Human-readable, ATS-friendly link text: host + path, no scheme. */
export function displayUrl(url: string): string {
  return url
    .trim()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//i, "")
    .replace(/^mailto:/i, "")
    .replace(/\/+$/, "");
}

export function itemHasContent(item: ResumeItem): boolean {
  return Boolean(
    item.title.trim() ||
      item.subtitle.trim() ||
      item.organization.trim() ||
      item.summary.trim() ||
      item.url.trim() ||
      item.bullets.some((b) => b.trim()) ||
      item.tags.some((tag) => tag.trim()),
  );
}

export function sectionTags(section: ResumeSection): string[] {
  return section.items.flatMap((item) => item.tags.map((tag) => tag.trim())).filter(Boolean);
}

type PageAttrs = {
  className: string;
  "data-paper": ResumeDocument["settings"]["paper"];
  style: CSSProperties;
  dir: "rtl" | "ltr";
  lang: Locale;
};

/** 8% accent mixed with white — used by the Modern template's tag chips. */
function softAccent(hex: string): string {
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return "#eef0f3";
  const value = Number.parseInt(match[1], 16);
  const mix = (channel: number) => Math.round(channel * 0.08 + 255 * 0.92);
  const r = mix((value >> 16) & 255);
  const g = mix((value >> 8) & 255);
  const b = mix(value & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** Common attributes for the paper element. Identical in preview and export. */
export function pageAttrs(
  templateId: TemplateId,
  doc: ResumeDocument,
  locale: Locale,
): PageAttrs {
  return {
    className: `cv-page cv-page--${templateId}`,
    "data-paper": doc.settings.paper,
    style: {
      "--cv-accent": doc.settings.accent,
      "--cv-accent-soft": softAccent(doc.settings.accent),
      "--cv-scale": String(doc.settings.fontScale),
    } as CSSProperties,
    dir: LOCALE_DIR[locale],
    lang: locale,
  };
}

export function ContactLine({ personal }: { personal: ResumePersonal }) {
  const place = [personal.city, personal.country].map((v) => v.trim()).filter(Boolean).join(", ");
  const items: { key: string; node: ReactNode }[] = [];

  if (personal.email.trim()) {
    const email = personal.email.trim();
    items.push({
      key: "email",
      node: (
        <a className="cv-ltr" href={`mailto:${email}`}>
          {email}
        </a>
      ),
    });
  }
  if (personal.phone.trim()) {
    items.push({
      key: "phone",
      node: <span className="cv-ltr">{personal.phone.trim()}</span>,
    });
  }
  if (place) {
    items.push({ key: "place", node: <span>{place}</span> });
  }
  for (const link of personal.links) {
    if (!link.url.trim()) continue;
    items.push({
      key: link.id,
      node: (
        <a className="cv-ltr" href={toHref(link.url)}>
          {displayUrl(link.url)}
        </a>
      ),
    });
  }

  if (items.length === 0) return null;

  return (
    <div className="cv-contact">
      {items.map((item, index) => (
        <Fragment key={item.key}>
          {index > 0 ? " " : null}
          <span className="cv-contact__item">{item.node}</span>
        </Fragment>
      ))}
    </div>
  );
}

export function Entry({
  item,
  locale,
  dateStyle,
  variant,
}: {
  item: ResumeItem;
  locale: Locale;
  dateStyle: DateStyle;
  variant: EntryVariant;
}) {
  const dates = formatRange(item, locale, dateStyle);
  const bullets = item.bullets.map((b) => b.trim()).filter(Boolean);
  const orgLine = [item.organization.trim(), item.location.trim()].filter(Boolean).join(" · ");

  return (
    <article className={variant === "inline" ? "cv-entry cv-entry--inline" : "cv-entry"}>
      {/* DOM order is dates → content so text extraction reads naturally. */}
      {variant === "gutter" && dates ? (
        <div className="cv-dates cv-entry__dates">{dates}</div>
      ) : null}
      <div className="cv-entry__main">
        <div className="cv-entry__head">
          <span className="cv-entry__heading">
            {item.title.trim() ? (
              <span className="cv-entry__title">{item.title.trim()}</span>
            ) : null}
            {item.subtitle.trim() ? (
              <span className="cv-entry__subtitle">
                {item.title.trim() ? " — " : ""}
                {item.subtitle.trim()}
              </span>
            ) : null}
          </span>
          {variant === "inline" && dates ? (
            <span className="cv-dates cv-entry__head-dates">{dates}</span>
          ) : null}
        </div>
        {orgLine ? <div className="cv-entry__org">{orgLine}</div> : null}
        {item.summary.trim() ? <p className="cv-entry__summary">{item.summary.trim()}</p> : null}
        {bullets.length > 0 ? (
          <ul className="cv-bullets">
            {bullets.map((bullet, index) => (
              <li key={index}>{bullet}</li>
            ))}
          </ul>
        ) : null}
        {item.url.trim() ? <div className="cv-entry__link cv-ltr">{displayUrl(item.url)}</div> : null}
      </div>
    </article>
  );
}

export function TagList({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;
  return (
    <div className="cv-tags">
      {tags.map((tag, index) => (
        <Fragment key={`${tag}-${index}`}>
          {index > 0 ? " " : null}
          <span className="cv-tag">{tag}</span>
        </Fragment>
      ))}
    </div>
  );
}

export function InlineList({ items }: { items: ResumeItem[] }) {
  const visible = items.filter((item) => item.title.trim() || item.subtitle.trim());
  if (visible.length === 0) return null;
  return (
    <div className="cv-inline-list">
      {visible.map((item) => (
        <div key={item.id} className="cv-inline-item">
          <span className="cv-inline-item__title">{item.title.trim()}</span>
          {item.subtitle.trim() ? (
            <span className="cv-inline-item__sub">{item.subtitle.trim()}</span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function SectionBody({
  section,
  locale,
  dateStyle,
  variant,
}: {
  section: ResumeSection;
  locale: Locale;
  dateStyle: DateStyle;
  variant: EntryVariant;
}) {
  if (section.layout === "tags") {
    return <TagList tags={sectionTags(section)} />;
  }
  if (section.layout === "inline") {
    return <InlineList items={section.items} />;
  }
  const items = section.items.filter(itemHasContent);
  return (
    <>
      {items.map((item) => (
        <Entry key={item.id} item={item} locale={locale} dateStyle={dateStyle} variant={variant} />
      ))}
    </>
  );
}

function sectionIsEmpty(section: ResumeSection): boolean {
  if (section.layout === "tags") return sectionTags(section).length === 0;
  if (section.layout === "inline") {
    return !section.items.some((item) => item.title.trim() || item.subtitle.trim());
  }
  return !section.items.some(itemHasContent);
}

/** Summary + visible sections, in document order. Shared by every template. */
export function ResumeBody({
  doc,
  locale,
  variant,
}: {
  doc: ResumeDocument;
  locale: Locale;
  variant: EntryVariant;
}) {
  const sections = doc.sections.filter((section) => section.visible && !sectionIsEmpty(section));

  return (
    <>
      {doc.summary.trim() ? (
        <section className="cv-summary">
          <p className="cv-summary__text">{doc.summary.trim()}</p>
        </section>
      ) : null}
      {sections.map((section) => (
        <section key={section.id} className="cv-section" data-section={section.type}>
          <h2 className="cv-section__title">{section.title.trim() || section.type}</h2>
          <SectionBody
            section={section}
            locale={locale}
            dateStyle={doc.settings.dateStyle}
            variant={variant}
          />
        </section>
      ))}
    </>
  );
}
