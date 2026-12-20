"use client";

import { Button, Field, Input } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/dictionaries";
import { newId } from "@/lib/resume/ids";
import type { ResumePersonal } from "@/lib/resume/schema";

import { IconButton } from "./controls";
import type { FieldErrors } from "./steps";

export function PersonalStep({
  personal,
  uiLocale,
  contentDir,
  errors,
  showError,
  onTouch,
  onChange,
}: {
  personal: ResumePersonal;
  uiLocale: Locale;
  contentDir: "ltr" | "rtl";
  errors: FieldErrors;
  showError: (key: string) => boolean;
  onTouch: (key: string) => void;
  onChange: (patch: Partial<ResumePersonal>) => void;
}) {
  const l = uiLocale;
  const errorFor = (key: string): string | undefined => {
    const messageKey = errors[key];
    return showError(key) && messageKey ? t(l, messageKey) : undefined;
  };

  function updateLink(linkId: string, patch: { label?: string; url?: string }) {
    onChange({
      links: personal.links.map((link) =>
        link.id === linkId ? { ...link, ...patch } : link,
      ),
    });
  }

  return (
    <div>
      <h2 className="font-display text-xl font-semibold">{t(l, "editor.personal")}</h2>
      <p className="mt-1 text-sm leading-relaxed text-ink-soft">
        {t(l, "editor.personalHint")}
      </p>
      <p className="mt-2 text-xs text-ink-soft/80">{t(l, "editor.requiredHint")}</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field
          label={t(l, "editor.field.fullName")}
          required
          error={errorFor("fullName")}
          className="sm:col-span-2"
        >
          <Input
            dir={contentDir}
            autoComplete="name"
            maxLength={120}
            value={personal.fullName}
            aria-invalid={Boolean(errorFor("fullName")) || undefined}
            onChange={(e) => onChange({ fullName: e.target.value })}
            onBlur={() => onTouch("fullName")}
          />
        </Field>

        <Field
          label={t(l, "editor.field.headline")}
          error={errorFor("headline")}
          className="sm:col-span-2"
        >
          <Input
            dir={contentDir}
            maxLength={160}
            value={personal.headline}
            onChange={(e) => onChange({ headline: e.target.value })}
            onBlur={() => onTouch("headline")}
          />
        </Field>

        <Field label={t(l, "editor.field.email")} required error={errorFor("email")}>
          <Input
            type="email"
            inputMode="email"
            autoComplete="email"
            dir="ltr"
            maxLength={200}
            value={personal.email}
            aria-invalid={Boolean(errorFor("email")) || undefined}
            onChange={(e) => onChange({ email: e.target.value })}
            onBlur={() => onTouch("email")}
          />
        </Field>

        <Field label={t(l, "editor.field.phone")} error={errorFor("phone")}>
          <Input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            maxLength={60}
            value={personal.phone}
            aria-invalid={Boolean(errorFor("phone")) || undefined}
            onChange={(e) => onChange({ phone: e.target.value })}
            onBlur={() => onTouch("phone")}
          />
        </Field>

        <Field label={t(l, "editor.field.city")}>
          <Input
            dir={contentDir}
            autoComplete="address-level2"
            maxLength={120}
            value={personal.city}
            onChange={(e) => onChange({ city: e.target.value })}
          />
        </Field>

        <Field label={t(l, "editor.field.country")}>
          <Input
            dir={contentDir}
            autoComplete="country-name"
            maxLength={120}
            value={personal.country}
            onChange={(e) => onChange({ country: e.target.value })}
          />
        </Field>
      </div>

      <div className="mt-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-ink-soft">
            {t(l, "editor.field.links")}
          </span>
          <Button
            variant="ghost"
            size="sm"
            disabled={personal.links.length >= 6}
            onClick={() =>
              onChange({
                links: [
                  ...personal.links,
                  { id: newId("link"), kind: "website", label: "", url: "" },
                ],
              })
            }
          >
            + {t(l, "editor.addLink")}
          </Button>
        </div>

        {personal.links.length === 0 ? null : (
          <div className="mt-2 grid gap-2">
            {personal.links.map((link) => {
              const urlError = errorFor(`link:${link.id}:url`);
              return (
                <div
                  key={link.id}
                  className="grid gap-2 rounded-lg border border-line bg-paper/50 p-2 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)_auto] sm:items-start"
                >
                  <Input
                    aria-label={t(l, "editor.linkLabel")}
                    placeholder={t(l, "editor.linkLabel")}
                    maxLength={80}
                    value={link.label}
                    onChange={(e) => updateLink(link.id, { label: e.target.value })}
                  />
                  <div>
                    <Input
                      aria-label={t(l, "editor.linkUrl")}
                      placeholder="linkedin.com/in/…"
                      dir="ltr"
                      inputMode="url"
                      maxLength={500}
                      value={link.url}
                      aria-invalid={Boolean(urlError) || undefined}
                      onChange={(e) => updateLink(link.id, { url: e.target.value })}
                      onBlur={() => onTouch(`link:${link.id}:url`)}
                    />
                    {urlError ? (
                      <p role="alert" className="mt-1 text-xs text-red-700">
                        {urlError}
                      </p>
                    ) : null}
                  </div>
                  <IconButton
                    label={t(l, "common.remove")}
                    className="justify-self-end sm:justify-self-auto"
                    onClick={() =>
                      onChange({
                        links: personal.links.filter((item) => item.id !== link.id),
                      })
                    }
                  >
                    ×
                  </IconButton>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
