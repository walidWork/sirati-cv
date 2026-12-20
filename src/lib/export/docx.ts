import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  LevelFormat,
  Packer,
  Paragraph,
  TextRun,
  convertMillimetersToTwip,
} from "docx";

import { LOCALE_DIR } from "@/lib/i18n/config";
import { formatRange } from "@/lib/resume/format";
import type { ResumeItem, ResumeSection } from "@/lib/resume/schema";
import {
  displayUrl,
  itemHasContent,
  sectionTags,
  toHref,
} from "@/templates/primitives";
import { PAGE_MARGINS } from "@/templates/resumeStyles";

import type { RenderInput } from "./standalone";

const mm = convertMillimetersToTwip;

/**
 * DOCX is the ATS-safe artifact: Word files are parsed reliably by every
 * applicant tracking system, including those that mangle Arabic PDFs. Layout
 * is deliberately plain — single column, real paragraphs, real bullet lists,
 * no tables, no text boxes.
 */
export async function buildDocx({ doc, locale, templateId }: RenderInput): Promise<Buffer> {
  const rtl = LOCALE_DIR[locale] === "rtl";
  const align = rtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
  const margins = PAGE_MARGINS[templateId];
  const isLetter = doc.settings.paper === "letter";
  const pageWidth = isLetter ? 215.9 : 210;
  const pageHeight = isLetter ? 279.4 : 297;

  const run = (
    text: string,
    options: {
      bold?: boolean;
      italics?: boolean;
      size?: number;
      color?: string;
      allCaps?: boolean;
    } = {},
  ): TextRun =>
    new TextRun({
      text,
      bold: options.bold,
      italics: options.italics,
      size: options.size ?? 21,
      color: options.color ?? "111827",
      rightToLeft: rtl,
      allCaps: !rtl && options.allCaps ? true : undefined,
    });

  const para = (
    children: (TextRun | ExternalHyperlink)[],
    options: {
      before?: number;
      after?: number;
      border?: { style: (typeof BorderStyle)[keyof typeof BorderStyle]; size: number; color: string; space: number };
      numbering?: { reference: string; level: number };
      keepNext?: boolean;
    } = {},
  ): Paragraph =>
    new Paragraph({
      children,
      bidirectional: rtl,
      alignment: align,
      keepNext: options.keepNext,
      border: options.border ? { bottom: options.border } : undefined,
      spacing: { before: options.before ?? 0, after: options.after ?? 0 },
      numbering: options.numbering,
    });

  const children: Paragraph[] = [];
  const { personal, settings } = doc;

  // ---- Header -------------------------------------------------------------
  if (personal.fullName.trim()) {
    children.push(
      para([run(personal.fullName.trim(), { bold: true, size: 34 })], { after: 40 }),
    );
  }
  if (personal.headline.trim()) {
    children.push(
      para([run(personal.headline.trim(), { size: 22, color: "4b5563" })], { after: 60 }),
    );
  }
  const place = [personal.city.trim(), personal.country.trim()].filter(Boolean).join(", ");
  const contactParts = [
    personal.email.trim(),
    personal.phone.trim(),
    place,
    ...personal.links.map((link) => displayUrl(link.url)).filter(Boolean),
  ].filter(Boolean);
  if (contactParts.length > 0) {
    children.push(
      para([run(contactParts.join(" · "), { size: 18, color: "4b5563" })], { after: 80 }),
    );
  }

  if (doc.summary.trim()) {
    children.push(para([run(doc.summary.trim(), { size: 21 })], { before: 160, after: 40 }));
  }

  // ---- Sections -----------------------------------------------------------
  for (const section of doc.sections) {
    if (!section.visible) continue;
    const body = sectionParagraphs(section);
    if (body.length === 0) continue;

    children.push(
      para(
        [run(section.title.trim() || section.type, { bold: true, size: 20, allCaps: true })],
        {
          before: 280,
          after: 100,
          keepNext: true,
          border: { style: BorderStyle.SINGLE, size: 6, color: "111827", space: 2 },
        },
      ),
      ...body,
    );
  }

  function entryParagraphs(item: ResumeItem): Paragraph[] {
    const out: Paragraph[] = [];
    const dates = formatRange(item, locale, settings.dateStyle);

    const head: (TextRun | ExternalHyperlink)[] = [];
    if (item.title.trim()) head.push(run(item.title.trim(), { bold: true, size: 22 }));
    if (item.subtitle.trim()) {
      head.push(
        run(`${item.title.trim() ? " — " : ""}${item.subtitle.trim()}`, {
          size: 22,
          italics: true,
          color: "4b5563",
        }),
      );
    }
    if (head.length > 0) out.push(para(head, { before: 140 }));

    const meta = [item.organization.trim(), item.location.trim(), dates].filter(Boolean).join(" · ");
    if (meta) {
      out.push(para([run(meta, { size: 19, color: "4b5563" })], { before: 10 }));
    }
    if (item.summary.trim()) {
      out.push(para([run(item.summary.trim(), { size: 21 })], { before: 20 }));
    }
    for (const bullet of item.bullets.map((b) => b.trim()).filter(Boolean)) {
      out.push(
        para([run(bullet, { size: 21 })], {
          before: 20,
          numbering: { reference: "cv-bullets", level: 0 },
        }),
      );
    }
    if (item.url.trim()) {
      out.push(
        para(
          [
            new ExternalHyperlink({
              link: toHref(item.url),
              children: [run(displayUrl(item.url), { size: 17, color: "4b5563" })],
            }),
          ],
          { before: 20 },
        ),
      );
    }
    return out;
  }

  function sectionParagraphs(section: ResumeSection): Paragraph[] {
    if (section.layout === "tags") {
      const tags = sectionTags(section);
      return tags.length > 0
        ? [para([run(tags.join(" · "), { size: 21 })], { before: 20 })]
        : [];
    }

    if (section.layout === "inline") {
      const parts = section.items
        .filter((item) => item.title.trim() || item.subtitle.trim())
        .map((item) =>
          item.subtitle.trim()
            ? `${item.title.trim()} — ${item.subtitle.trim()}`
            : item.title.trim(),
        );
      return parts.length > 0
        ? [para([run(parts.join("   ·   "), { size: 21 })], { before: 20 })]
        : [];
    }

    return section.items.filter(itemHasContent).flatMap(entryParagraphs);
  }

  const document = new Document({
    creator: "Sirati",
    title: personal.fullName.trim() || "CV",
    description: "Curriculum vitae",
    styles: {
      default: {
        document: {
          run: { font: "Arial", size: 21 },
          paragraph: { spacing: { line: 270, after: 0 } },
        },
      },
    },
    numbering: {
      config: [
        {
          reference: "cv-bullets",
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: "•",
              alignment: align,
              style: {
                paragraph: {
                  indent: rtl
                    ? { right: 340, hanging: 220 }
                    : { left: 340, hanging: 220 },
                },
              },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: mm(pageWidth), height: mm(pageHeight) },
            margin: {
              top: mm(margins.top),
              bottom: mm(margins.top),
              left: mm(margins.side),
              right: mm(margins.side),
            },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(document);
}
