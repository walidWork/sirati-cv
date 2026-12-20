import Link from "next/link";
import { notFound } from "next/navigation";

import { MiniPreview, previewDocument } from "@/components/MiniPreview";
import { buttonClass } from "@/components/ui";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/dictionaries";
import { sampleDocument } from "@/lib/resume/sample";
import { getCurrentUser } from "@/lib/supabase/server";
import { TEMPLATE_LIST } from "@/templates/registry";

function Check() {
  return (
    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-ink text-white">
      <svg viewBox="0 0 16 16" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;

  const user = await getCurrentUser();
  const startHref = user ? `/${locale}/dashboard` : `/${locale}/signup`;
  const templateHref = (id: string) =>
    user ? `/${locale}/dashboard?template=${id}` : `/${locale}/signup?template=${id}`;

  const sample = sampleDocument(locale);
  const heroDoc = previewDocument(sample, "compact");

  const bullets = [
    t(locale, "landing.atsBullet1"),
    t(locale, "landing.atsBullet2"),
    t(locale, "landing.atsBullet3"),
  ];

  return (
    <main>
      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-14 pb-20 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:pt-20">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-ink-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            {t(locale, "landing.eyebrow")}
          </p>
          <h1 className="mt-6 font-display text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl lg:text-[54px]">
            {t(locale, "landing.title")}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
            {t(locale, "landing.subtitle")}
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href={startHref} className={buttonClass("primary", "lg")}>
              {t(locale, "landing.ctaPrimary")}
            </Link>
            <Link href={`/${locale}/templates`} className={buttonClass("secondary", "lg")}>
              {t(locale, "landing.ctaSecondary")}
            </Link>
          </div>
          <ul className="mt-10 grid gap-2.5 text-sm text-ink-soft">
            {bullets.map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <Check />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-[560px]">
          <div className="rounded-2xl border border-line bg-white/70 p-3 sm:p-4">
            <MiniPreview
              doc={heroDoc}
              locale={locale}
              templateId="compact"
              className="border-line/70"
            />
          </div>
          <div className="absolute -bottom-4 start-5 rounded-lg border border-line bg-white px-3 py-2 text-xs font-medium shadow-sm">
            <span dir="ltr">A4 · {t(locale, "editor.pages", { count: 1 })}</span> ·{" "}
            {t(locale, "templates.compact")}
          </div>
        </div>
      </section>

      {/* Three pillars */}
      <section className="border-y border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-3">
          <div>
            <p className="font-display text-sm font-semibold tracking-widest text-accent">01</p>
            <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight">
              {t(locale, "landing.languagesTitle")}
            </h2>
            <p className="mt-3 leading-relaxed text-ink-soft">
              {t(locale, "landing.languagesBody")}
            </p>
          </div>
          <div>
            <p className="font-display text-sm font-semibold tracking-widest text-accent">02</p>
            <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight">
              {t(locale, "landing.atsTitle")}
            </h2>
            <p className="mt-3 leading-relaxed text-ink-soft">{t(locale, "landing.atsBody")}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {["PDF", "DOCX", "TXT"].map((format) => (
                <span
                  key={format}
                  className="rounded border border-line px-2 py-0.5 text-xs font-medium text-ink-soft"
                >
                  {format}
                </span>
              ))}
            </div>
          </div>
          <div>
            <p className="font-display text-sm font-semibold tracking-widest text-accent">03</p>
            <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight">
              {t(locale, "landing.templatesTitle")}
            </h2>
            <p className="mt-3 leading-relaxed text-ink-soft">
              {t(locale, "landing.templatesSubtitle")}
            </p>
            <Link
              href={`/${locale}/templates`}
              className="mt-4 inline-flex items-center gap-1 text-sm font-medium underline underline-offset-4 hover:text-accent"
            >
              {t(locale, "landing.ctaSecondary")} →
            </Link>
          </div>
        </div>
      </section>

      {/* Template strip */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              {t(locale, "landing.templatesTitle")}
            </h2>
            <p className="mt-2 max-w-xl text-ink-soft">
              {t(locale, "landing.templatesSubtitle")}
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {TEMPLATE_LIST.map((template) => (
            // The preview contains real anchors (mailto:, tel:, links), so the
            // card cannot be wrapped in a <Link>. A stretched link on the title
            // keeps the whole card clickable without nesting <a> tags.
            <article key={template.id} className="group relative flex flex-col">
              <div className="transition-transform duration-300 group-hover:-translate-y-1">
                <MiniPreview
                  doc={previewDocument(sample, template.id)}
                  locale={locale}
                  templateId={template.id}
                />
              </div>
              <div className="mt-4 flex items-center justify-between gap-2">
                <h3 className="font-display text-xl font-semibold">
                  <Link
                    href={templateHref(template.id)}
                    className="after:absolute after:inset-0 focus-visible:outline-none"
                  >
                    {t(locale, template.nameKey)}
                  </Link>
                </h3>
                <span className="text-sm text-ink-soft transition-colors group-hover:text-accent">
                  {t(locale, "templates.use")} →
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                {t(locale, template.descriptionKey)}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Languages band */}
      <section className="bg-ink text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 sm:px-8 md:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              {t(locale, "landing.languagesTitle")}
            </h2>
            <p className="mt-4 max-w-lg leading-relaxed text-white/70">
              {t(locale, "landing.languagesBody")}
            </p>
            <Link href={startHref} className={buttonClass("accent", "lg", "mt-8")}>
              {t(locale, "landing.ctaPrimary")}
            </Link>
          </div>
          <div className="grid gap-3">
            {[
              { code: "ar", name: "العربية", dir: "rtl" as const, sample: "سيرة ذاتية واضحة، تقرؤها الأنظمة." },
              { code: "fr", name: "Français", dir: "ltr" as const, sample: "Un CV clair, lisible par les ATS." },
              { code: "en", name: "English", dir: "ltr" as const, sample: "A CV that software can read." },
            ].map((item) => (
              <div
                key={item.code}
                dir={item.dir}
                className="flex items-baseline justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-4"
              >
                <span className="font-display text-2xl font-semibold">{item.name}</span>
                <span className="text-sm text-white/60">{item.sample}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
