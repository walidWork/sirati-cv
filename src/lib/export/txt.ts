import { LOCALE_DIR } from "@/lib/i18n/config";
import { formatRange } from "@/lib/resume/format";

import { displayUrl, itemHasContent, sectionTags } from "@/templates/primitives";

import type { RenderInput } from "./standalone";

/**
 * Plain text: the lowest common denominator. Every parser on earth handles
 * it, so it is the fallback when a portal rejects both PDF and DOCX.
 */
export function buildTxt({ doc, locale }: RenderInput): string {
  const rtl = LOCALE_DIR[locale] === "rtl";
  const lines: string[] = [];
  const heading = (text: string) => (rtl ? text : text.toUpperCase());
  const { personal, settings } = doc;

  if (personal.fullName.trim()) lines.push(heading(personal.fullName.trim()));
  if (personal.headline.trim()) lines.push(personal.headline.trim());

  const place = [personal.city.trim(), personal.country.trim()].filter(Boolean).join(", ");
  const contact = [
    personal.email.trim(),
    personal.phone.trim(),
    place,
    ...personal.links.map((link) => displayUrl(link.url)).filter(Boolean),
  ].filter(Boolean);
  if (contact.length > 0) lines.push(contact.join(" · "));

  if (doc.summary.trim()) {
    lines.push("", doc.summary.trim());
  }

  for (const section of doc.sections) {
    if (!section.visible) continue;

    if (section.layout === "tags") {
      const tags = sectionTags(section);
      if (tags.length === 0) continue;
      lines.push("", heading(section.title.trim() || section.type), tags.join(", "));
      continue;
    }

    if (section.layout === "inline") {
      const parts = section.items
        .filter((item) => item.title.trim() || item.subtitle.trim())
        .map((item) =>
          item.subtitle.trim()
            ? `${item.title.trim()} — ${item.subtitle.trim()}`
            : item.title.trim(),
        );
      if (parts.length === 0) continue;
      lines.push("", heading(section.title.trim() || section.type), parts.join(" · "));
      continue;
    }

    const items = section.items.filter(itemHasContent);
    if (items.length === 0) continue;

    lines.push("", heading(section.title.trim() || section.type));
    for (const item of items) {
      lines.push("");
      const titleLine = [item.title.trim(), item.subtitle.trim() ? `— ${item.subtitle.trim()}` : ""]
        .filter(Boolean)
        .join(" ");
      if (titleLine) lines.push(titleLine);

      const meta = [
        item.organization.trim(),
        item.location.trim(),
        formatRange(item, locale, settings.dateStyle),
      ]
        .filter(Boolean)
        .join(" · ");
      if (meta) lines.push(meta);
      if (item.summary.trim()) lines.push(item.summary.trim());
      for (const bullet of item.bullets.map((b) => b.trim()).filter(Boolean)) {
        lines.push(`- ${bullet}`);
      }
      if (item.url.trim()) lines.push(displayUrl(item.url));
    }
  }

  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}
