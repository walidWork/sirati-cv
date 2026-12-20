"use client";

import { Button, Field, Input, Textarea } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import { t, type MessageKey } from "@/lib/i18n/dictionaries";
import { emptyItem, SECTION_META, type ItemField } from "@/lib/resume/presets";
import type { ResumeItem, ResumeSection, SectionType } from "@/lib/resume/schema";

import { IconButton, TagsInput, moveInArray } from "./controls";
import type { FieldErrors } from "./steps";

const FIELD_LABEL: Record<ItemField, MessageKey> = {
  title: "editor.field.title",
  subtitle: "editor.field.subtitle",
  organization: "editor.field.organization",
  location: "editor.field.location",
  dates: "editor.field.start",
  summary: "editor.field.summary",
  bullets: "editor.field.bullets",
  tags: "editor.field.tags",
  url: "editor.field.url",
};

function itemHeading(
  section: ResumeSection,
  item: ResumeItem,
  index: number,
  contentLocale: Locale,
): string {
  const meta = SECTION_META[section.type];
  const explicit = item.title.trim();
  if (explicit) return explicit;
  if (meta.layout === "tags") {
    const tags = item.tags.slice(0, 3).join(", ");
    if (tags) return tags;
  }
  return `${meta.titles[contentLocale]} ${index + 1}`;
}

export function SectionStep({
  section: sectionProp,
  sectionType,
  uiLocale,
  contentLocale,
  contentDir,
  sectionIndex,
  sectionCount,
  errors,
  showError,
  onTouch,
  onSectionChange,
  onMoveSection,
  onDeleteSection,
  onAddMissing,
}: {
  section: ResumeSection | null;
  sectionType: SectionType;
  uiLocale: Locale;
  contentLocale: Locale;
  contentDir: "ltr" | "rtl";
  sectionIndex: number;
  sectionCount: number;
  errors: FieldErrors;
  showError: (key: string) => boolean;
  onTouch: (key: string) => void;
  onSectionChange: (updater: (section: ResumeSection) => ResumeSection) => void;
  onMoveSection: (direction: -1 | 1) => void;
  onDeleteSection: () => void;
  onAddMissing: () => void;
}) {
  const l = uiLocale;
  const meta = SECTION_META[sectionType];

  if (!sectionProp) {
    return (
      <div>
        <h2 className="font-display text-xl font-semibold">
          {meta.titles[contentLocale]}
        </h2>
        <div className="mt-4 rounded-xl border border-dashed border-line bg-paper/50 px-4 py-8 text-center">
          <p className="text-sm text-ink-soft">{t(l, "editor.sectionMissing")}</p>
          <Button className="mt-4" onClick={onAddMissing}>
            + {t(l, "editor.addThisSection")}
          </Button>
        </div>
      </div>
    );
  }

  const section: ResumeSection = sectionProp;
  const err = (key: string): string | undefined => {
    const messageKey = errors[key];
    return showError(key) && messageKey ? t(l, messageKey) : undefined;
  };

  function fieldLabel(field: ItemField): string {
    if (section.type === "languages") {
      if (field === "title") return t(l, "editor.field.language");
      if (field === "subtitle") return t(l, "editor.field.level");
    }
    if (section.type === "education") {
      if (field === "title") return t(l, "editor.field.degree");
      if (field === "organization") return t(l, "editor.field.institution");
    }
    if (section.type === "projects" && field === "subtitle") {
      return t(l, "editor.field.tech");
    }
    return t(l, FIELD_LABEL[field]);
  }

  function updateItem(itemId: string, patch: Partial<ResumeItem>) {
    onSectionChange((current) => ({
      ...current,
      items: current.items.map((entry) =>
        entry.id === itemId ? { ...entry, ...patch } : entry,
      ),
    }));
  }

  function renderField(item: ResumeItem, field: ItemField) {
    const full = "sm:col-span-2";
    const update = (patch: Partial<ResumeItem>) => updateItem(item.id, patch);

    switch (field) {
      case "title": {
        const key = `item:${item.id}:title`;
        const error = err(key);
        return (
          <Field key={field} label={fieldLabel(field)} error={error} className={full}>
            <Input
              dir={contentDir}
              maxLength={200}
              value={item.title}
              aria-invalid={Boolean(error) || undefined}
              onChange={(e) => update({ title: e.target.value })}
              onBlur={() => onTouch(key)}
            />
          </Field>
        );
      }
      case "subtitle":
        return (
          <Field key={field} label={fieldLabel(field)} className={full}>
            <Input
              dir={contentDir}
              maxLength={200}
              value={item.subtitle}
              onChange={(e) => update({ subtitle: e.target.value })}
            />
          </Field>
        );
      case "organization":
        return (
          <Field key={field} label={fieldLabel(field)}>
            <Input
              dir={contentDir}
              maxLength={200}
              value={item.organization}
              onChange={(e) => update({ organization: e.target.value })}
            />
          </Field>
        );
      case "location":
        return (
          <Field key={field} label={fieldLabel(field)}>
            <Input
              dir={contentDir}
              maxLength={120}
              value={item.location}
              onChange={(e) => update({ location: e.target.value })}
            />
          </Field>
        );
      case "url": {
        const key = `item:${item.id}:url`;
        const error = err(key);
        return (
          <Field key={field} label={fieldLabel(field)} error={error} className={full}>
            <Input
              dir="ltr"
              inputMode="url"
              placeholder="https://"
              maxLength={500}
              value={item.url}
              aria-invalid={Boolean(error) || undefined}
              onChange={(e) => update({ url: e.target.value })}
              onBlur={() => onTouch(key)}
            />
          </Field>
        );
      }
      case "summary":
        return (
          <Field key={field} label={fieldLabel(field)} className={full}>
            <Textarea
              dir={contentDir}
              rows={3}
              maxLength={2000}
              value={item.summary}
              onChange={(e) => update({ summary: e.target.value })}
            />
          </Field>
        );
      case "tags": {
        const key = `item:${item.id}:tags`;
        const error = err(key);
        return (
          <Field key={field} label={fieldLabel(field)} error={error} className={full}>
            <TagsInput
              dir={contentDir}
              ariaLabel={fieldLabel(field)}
              invalid={Boolean(error)}
              value={item.tags}
              onChange={(tags) => update({ tags })}
              onBlur={() => onTouch(key)}
            />
          </Field>
        );
      }
      case "dates": {
        const key = `item:${item.id}:dates`;
        const error = err(key);
        const startInvalid = Boolean(error) && errors[key] === "validation.dateStart";
        return (
          <div key={field} className="grid grid-cols-2 gap-3 sm:col-span-2">
            <Field label={t(l, "editor.field.start")}>
              <Input
                type="month"
                dir="ltr"
                value={item.start}
                aria-invalid={startInvalid || undefined}
                onChange={(e) => update({ start: e.target.value })}
                onBlur={() => onTouch(key)}
              />
            </Field>
            <Field label={t(l, "editor.field.end")}>
              <Input
                type="month"
                dir="ltr"
                value={item.current ? "" : item.end}
                disabled={item.current}
                aria-invalid={Boolean(error) && !startInvalid ? true : undefined}
                onChange={(e) => update({ end: e.target.value })}
                onBlur={() => onTouch(key)}
              />
            </Field>
            <label className="col-span-2 flex items-center gap-2 text-sm text-ink-soft">
              <input
                type="checkbox"
                checked={item.current}
                onChange={(e) =>
                  update({
                    current: e.target.checked,
                    ...(e.target.checked ? { end: "" } : {}),
                  })
                }
                className="h-4 w-4 accent-[#141413]"
              />
              {t(l, "editor.field.current")}
            </label>
            {error ? (
              <p role="alert" className="col-span-2 -mt-1 text-xs text-red-700">
                {error}
              </p>
            ) : null}
          </div>
        );
      }
      case "bullets":
        return (
          <div key={field} className="grid gap-2 sm:col-span-2">
            <span className="text-xs font-medium text-ink-soft">
              {t(l, "editor.field.bullets")}
            </span>
            {item.bullets.map((bullet, index) => (
              <div key={index} className="flex items-start gap-1.5">
                <Textarea
                  dir={contentDir}
                  rows={2}
                  maxLength={600}
                  aria-label={`${t(l, "editor.field.bullets")} ${index + 1}`}
                  value={bullet}
                  onChange={(e) =>
                    update({
                      bullets: item.bullets.map((value, i) =>
                        i === index ? e.target.value : value,
                      ),
                    })
                  }
                  className="min-h-16"
                />
                <IconButton
                  label={t(l, "common.remove")}
                  onClick={() =>
                    update({ bullets: item.bullets.filter((_, i) => i !== index) })
                  }
                >
                  ×
                </IconButton>
              </div>
            ))}
            <div>
              <Button
                variant="ghost"
                size="sm"
                disabled={item.bullets.length >= 20}
                onClick={() => update({ bullets: [...item.bullets, ""] })}
              >
                + {t(l, "editor.addBullet")}
              </Button>
            </div>
          </div>
        );
      default:
        return null;
    }
  }

  const displayTitle = section.title.trim() || meta.titles[contentLocale];
  const sectionTitleError = err("section:title");

  return (
    <div>
      <div className="flex flex-wrap items-start gap-x-2 gap-y-1">
        <Field
          label={t(l, "editor.field.sectionTitle")}
          error={sectionTitleError}
          className="min-w-0 flex-1 basis-48"
        >
          <Input
            dir={contentDir}
            maxLength={120}
            value={section.title}
            aria-invalid={Boolean(sectionTitleError) || undefined}
            onChange={(e) =>
              onSectionChange((current) => ({ ...current, title: e.target.value }))
            }
            onBlur={() => onTouch("section:title")}
            className="font-display text-base font-semibold"
          />
        </Field>

        <div className="flex shrink-0 items-center gap-0.5 pt-5">
          <IconButton
            label={`${t(l, "editor.moveUp")} — ${displayTitle}`}
            disabled={sectionIndex <= 0}
            onClick={() => onMoveSection(-1)}
          >
            ↑
          </IconButton>
          <IconButton
            label={`${t(l, "editor.moveDown")} — ${displayTitle}`}
            disabled={sectionIndex < 0 || sectionIndex >= sectionCount - 1}
            onClick={() => onMoveSection(1)}
          >
            ↓
          </IconButton>
          <IconButton
            label={section.visible ? t(l, "editor.hideSection") : t(l, "editor.showSection")}
            onClick={() =>
              onSectionChange((current) => ({ ...current, visible: !current.visible }))
            }
          >
            {section.visible ? "◉" : "○"}
          </IconButton>
          <IconButton
            label={t(l, "common.delete")}
            className="text-red-700 hover:bg-red-50"
            onClick={onDeleteSection}
          >
            ×
          </IconButton>
        </div>
      </div>

      {section.visible ? null : (
        <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {t(l, "editor.sectionHiddenNote")}
        </p>
      )}

      {section.items.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-line px-3 py-6 text-center text-sm text-ink-soft">
          {t(l, "editor.noItems")}
        </p>
      ) : (
        <div className="mt-4 grid gap-3">
          {section.items.map((item, itemIndex) => {
            const heading = itemHeading(section, item, itemIndex, contentLocale);
            return (
              <div
                key={item.id}
                className="rounded-lg border border-line bg-paper/50 p-3"
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-ink-soft">
                    {heading}
                  </span>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <IconButton
                      label={`${t(l, "editor.moveUp")} — ${heading}`}
                      disabled={itemIndex === 0}
                      onClick={() =>
                        onSectionChange((current) => ({
                          ...current,
                          items: moveInArray(current.items, itemIndex, -1),
                        }))
                      }
                    >
                      ↑
                    </IconButton>
                    <IconButton
                      label={`${t(l, "editor.moveDown")} — ${heading}`}
                      disabled={itemIndex === section.items.length - 1}
                      onClick={() =>
                        onSectionChange((current) => ({
                          ...current,
                          items: moveInArray(current.items, itemIndex, 1),
                        }))
                      }
                    >
                      ↓
                    </IconButton>
                    <IconButton
                      label={`${t(l, "editor.removeItem")} — ${heading}`}
                      className="text-red-700 hover:bg-red-50"
                      onClick={() =>
                        onSectionChange((current) => ({
                          ...current,
                          items: current.items.filter((entry) => entry.id !== item.id),
                        }))
                      }
                    >
                      ×
                    </IconButton>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {meta.fields.map((field) => renderField(item, field))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Button
        variant="secondary"
        size="sm"
        className="mt-3"
        disabled={section.items.length >= 60}
        onClick={() =>
          onSectionChange((current) => ({
            ...current,
            items: [...current.items, emptyItem()],
          }))
        }
      >
        + {t(l, "editor.addItem")}
      </Button>
    </div>
  );
}
