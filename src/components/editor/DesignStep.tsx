"use client";

import { useState } from "react";

import { Button, Field, Select } from "@/components/ui";
import { LOCALES, LOCALE_LABELS, type Locale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/dictionaries";
import { SECTION_META } from "@/lib/resume/presets";
import {
  DATE_STYLES,
  PAPER_SIZES,
  SECTION_TYPES,
  TEMPLATE_IDS,
  type ResumeDocument,
  type ResumeRecord,
  type SectionType,
  type TemplateId,
} from "@/lib/resume/schema";
import { TEMPLATES } from "@/templates/registry";

export function DesignStep({
  record,
  uiLocale,
  onTemplateChange,
  onLocaleChange,
  onSettingsChange,
  onAddSection,
}: {
  record: ResumeRecord;
  uiLocale: Locale;
  onTemplateChange: (templateId: TemplateId) => void;
  onLocaleChange: (locale: Locale) => void;
  onSettingsChange: (patch: Partial<ResumeDocument["settings"]>) => void;
  onAddSection: (type: SectionType) => void;
}) {
  const l = uiLocale;
  const doc = record.document;
  const [pending, setPending] = useState<SectionType>("custom");

  const available = SECTION_TYPES.filter(
    (type) => type === "custom" || !doc.sections.some((section) => section.type === type),
  );
  const sectionToAdd = available.includes(pending) ? pending : available[0];

  return (
    <div>
      <h2 className="font-display text-xl font-semibold">{t(l, "editor.design")}</h2>
      <p className="mt-1 text-sm leading-relaxed text-ink-soft">
        {t(l, "editor.designHint")}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Field label={t(l, "editor.template")}>
          <Select
            value={record.templateId}
            onChange={(e) => onTemplateChange(e.target.value as TemplateId)}
          >
            {TEMPLATE_IDS.map((templateId) => (
              <option key={templateId} value={templateId}>
                {t(l, TEMPLATES[templateId].nameKey)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t(l, "editor.contentLanguage")}>
          <Select
            value={record.locale}
            onChange={(e) => onLocaleChange(e.target.value as Locale)}
          >
            {LOCALES.map((code) => (
              <option key={code} value={code}>
                {LOCALE_LABELS[code]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t(l, "editor.paper")}>
          <Select
            value={doc.settings.paper}
            onChange={(e) =>
              onSettingsChange({
                paper: e.target.value as ResumeDocument["settings"]["paper"],
              })
            }
          >
            {PAPER_SIZES.map((size) => (
              <option key={size} value={size}>
                {size === "a4" ? "A4" : "Letter"}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t(l, "editor.dateStyle")}>
          <Select
            value={doc.settings.dateStyle}
            onChange={(e) =>
              onSettingsChange({
                dateStyle: e.target.value as ResumeDocument["settings"]["dateStyle"],
              })
            }
          >
            {DATE_STYLES.map((style) => (
              <option key={style} value={style}>
                {style === "numeric" ? t(l, "editor.dateNumeric") : "Sep 2024"}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t(l, "editor.accent")}>
          <input
            type="color"
            value={doc.settings.accent}
            aria-label={t(l, "editor.accent")}
            onChange={(e) => onSettingsChange({ accent: e.target.value })}
            className="h-9 w-full cursor-pointer rounded-md border border-line bg-white p-1"
          />
        </Field>
        <Field
          label={`${t(l, "editor.density")} — ${Math.round(doc.settings.fontScale * 100)}%`}
        >
          <input
            type="range"
            min={0.85}
            max={1.15}
            step={0.01}
            value={doc.settings.fontScale}
            aria-label={t(l, "editor.density")}
            onChange={(e) => onSettingsChange({ fontScale: Number(e.target.value) })}
            className="h-9 w-full accent-[#141413]"
          />
        </Field>
      </div>

      <div className="mt-6 border-t border-line pt-4">
        <h3 className="font-display text-base font-semibold">
          {t(l, "editor.addSection")}
        </h3>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Select
            aria-label={t(l, "editor.addSection")}
            value={sectionToAdd ?? ""}
            disabled={available.length === 0}
            onChange={(e) => setPending(e.target.value as SectionType)}
            className="min-w-0 flex-1 basis-44"
          >
            {available.map((type) => (
              <option key={type} value={type}>
                {SECTION_META[type].titles[record.locale]}
              </option>
            ))}
          </Select>
          <Button
            variant="secondary"
            disabled={!sectionToAdd}
            onClick={() => {
              if (sectionToAdd) onAddSection(sectionToAdd);
              setPending("custom");
            }}
          >
            {t(l, "common.add")}
          </Button>
        </div>
      </div>

      <p className="mt-5 border-t border-line pt-4 text-xs leading-relaxed text-ink-soft">
        {t(l, "editor.atsNote")}
      </p>
    </div>
  );
}
