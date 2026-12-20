import Link from "next/link";
import { notFound } from "next/navigation";

import { MiniPreview, previewDocument } from "@/components/MiniPreview";
import { buttonClass } from "@/components/ui";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/dictionaries";
import { sampleDocument } from "@/lib/resume/sample";
import { getCurrentUser } from "@/lib/supabase/server";
import { TEMPLATE_LIST } from "@/templates/registry";

export default async function TemplatesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;

  const user = await getCurrentUser();
  const sample = sampleDocument(locale);

  return (
    <main className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
      <p className="text-xs font-semibold tracking-widest text-accent uppercase">
        {t(locale, "nav.templates")}
      </p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
        {t(locale, "templates.title")}
      </h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">
        {t(locale, "templates.subtitle")}
      </p>

      <div className="mt-12 grid gap-10 md:grid-cols-3">
        {TEMPLATE_LIST.map((template) => {
          const href = user
            ? `/${locale}/dashboard?template=${template.id}`
            : `/${locale}/signup?template=${template.id}`;
          return (
            <article key={template.id} className="flex flex-col">
              <MiniPreview
                doc={previewDocument(sample, template.id)}
                locale={locale}
                templateId={template.id}
              />
              <div className="mt-5 flex items-baseline justify-between gap-3">
                <h2 className="font-display text-2xl font-semibold">
                  {t(locale, template.nameKey)}
                </h2>
                <span className="rounded-full border border-line bg-white px-2.5 py-0.5 text-[11px] font-medium text-ink-soft">
                  A4 / Letter
                </span>
              </div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">
                {t(locale, template.descriptionKey)}
              </p>
              <Link
                href={href}
                className={buttonClass("primary", "md", "mt-5 self-start")}
              >
                {t(locale, "templates.use")}
              </Link>
            </article>
          );
        })}
      </div>
    </main>
  );
}
