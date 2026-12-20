# Sirati — build plan & decision log

## Product

A CV builder for students and junior job seekers in French, Arabic and English (FR/Maghreb first). The promise is a CV that is clear for humans and readable by software — not a claim that any CV "passes ATS". DOCX and TXT are the canonical ATS artifacts; PDF is the human-facing document.

**MVP scope (done):** accounts (Supabase, optional — local draft mode works without it), CV list, section-based editor with live A4/Letter preview, three single-column templates (Classic, Compact, Modern), export PDF + DOCX + TXT, three UI languages with full RTL (including Arabic CVs with Latin digits).

**Out of MVP:** AI writing, cover letters, LinkedIn import, public share links, ATS scoring, payments, profile photos.

## Architecture decisions

| Decision | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16.5 App Router, React 19.3, TypeScript 5.9 | Server components for marketing pages, client components only for editor/dashboard/forms. `src/proxy.ts` (Next 16's middleware) handles locale redirects, session refresh and route guards. |
| Styling | Tailwind CSS 4.3 with `@theme` tokens | App chrome only. The resume itself uses one plain-CSS string (`RESUME_CSS`) shared by app and exports. |
| Domain model | One JSONB `document` per CV, validated by Zod (`lib/resume/schema.ts`, `SCHEMA_VERSION = 1`) | Single source of truth for editor, templates and exports. One `ResumeItem` shape for every section type; field visibility comes from `SECTION_META`. Section presets: `student`, `junior`, `academic`. |
| Templates | Code (`templates/registry.tsx`), not DB rows | Classic / Compact / Modern are React components over shared primitives. Layout is single-column; Classic uses a CSS grid date gutter while keeping DOM order date → entry. |
| i18n | Hand-rolled flat-key dictionaries (`fr`, `en`, `ar`) with typed `t(locale, key, vars)` | No extra dependency; ~120 keys; default locale `fr`. `Intl` locale for Arabic is `ar-MA-u-nu-latn`. |
| RTL | `dir="rtl"` on `<html>`; letter-spacing disabled; dates/phones/URLs isolated LTR; manual hyphenation; Noto Naskh/Sans Arabic | Keeps Arabic joining intact and prevents numbers/URLs from flipping. |
| Persistence | Repo interface with two adapters: Supabase (RLS) when configured, otherwise `localStorage` seeded with a sample CV | App is fully usable without credentials; RLS is the real security boundary. |
| Editor UX | Step-by-step form derived from the document (`components/editor/steps.ts`): personal → profile → core sections in fixed order → extra sections → design | One mental model for a long form without hiding free navigation: the step rail allows jumping, Next validates the current step, Back is always free. Section reordering changes only the CV order, not the step order. Mobile uses a Content/Preview toggle and a pinned footer; RTL uses logical properties and mirrored icons. |
| Validation | Hand-written per-step rules (required name + email, email/phone/URL formats, date order, tags) with messages from the dictionaries | Zod guards persisted/exported documents, but form feedback needs field-level keys and focus management; blank preset entries are skipped so a fresh CV never starts in an error state. |
| PDF export | Stateless route → standalone HTML → separate headless-Chromium service (`services/exporter`) | Same HTML/CSS as preview. Service holds a shared secret, 2 MB body cap, A4 via `preferCSSPageSize`. Unconfigured → `503 EXPORTER_UNAVAILABLE`, UI offers Print (browser print of the same HTML). |
| DOCX / TXT | Generated in-route (`docx` 9, hand-written TXT) | Real Word styles, numbering, RTL-aware runs, A4/Letter page size; standard structure regardless of template. |
| Reference PDF (`Lukgaf July 2024.pdf`) | Layout inspiration for Classic only (ALL-CAPS headings, serif type, date gutter) | Its academic section set became the `academic` preset, not the default. It was US Letter and its embedded fonts lacked `ToUnicode` (extraction produced `2020�2024`); ours embeds fonts with `ToUnicode` and defaults to A4. |

## Milestones

- [x] **M0 — Scaffold:** Next 16 + TS + Tailwind 4, toolchain pinned, `.env.example`, scripts.
- [x] **M1 — Domain:** Zod schema, presets, sample documents (fr/en/ar), formatting helpers, repo adapters, i18n dictionaries.
- [x] **M2 — Data:** Supabase migrations `0001_init.sql` (profiles, resumes, resume_versions, exports, storage bucket, triggers, RLS, storage policies) and `0002_profiles_oauth_and_grants.sql` (Google `avatar_url`, metadata-driven profile trigger, explicit grants, column-level `profiles` update), browser/server clients, proxy guards, PKCE auth callback for email + Google, local stack config (`supabase/config.jsonc`).
- [x] **M3 — Templates:** `RESUME_CSS`, primitives, Classic, Compact, Modern, registry, standalone export HTML.
- [x] **M4 — Exports:** TXT, DOCX, PDF client + `/api/export/[format]` (in-memory rate limit), `/api/render` for Print, exporter service + Dockerfile with fonts.
- [x] **M5 — App:** landing, templates gallery, login/signup (email + Google), dashboard, step-by-step editor (validation with inline errors and focus, step rail with statuses, free navigation, autosave with flush on leave/hide/unmount, section/item reorder, hide/delete/add section, template/locale/paper/date style/accent/font scale, live preview, mobile Content/Preview switch and pinned footer), settings, print view, delete-account route.
- [x] **M6 — Verification:** typecheck, production build, route smoke tests, two-user RLS/privilege test (`scripts/test-rls.mjs`, 26/26), browser auth E2E (24/24, two users + Google redirect chain + cancelled consent), browser editor E2E (105/105: steps, validation, reorder, autosave flush, reload persistence, FR/AR/EN, RTL, mobile 390×844, DB state), DOCX package inspection, PDF font/`ToUnicode`/text extraction checks, hydration warnings fixed (nested anchors on landing, favicon).

## Post-MVP roadmap

1. **Pagination parity** — measure against real `@page` content boxes (or print the preview via the exporter in the editor) so the page count matches exported PDF exactly, including `break-inside: avoid`. Right now the badge is an estimate (`≈`).
2. **Arabic PDF extraction** — evaluate a post-processing step that normalises presentation forms via `/ToUnicode` remapping so PDF parsers see base letters; keep DOCX/TXT as the recommended ATS artifacts meanwhile.
3. **Template-aware DOCX** — optional styling per template (accent colour, section rules) while keeping single-column structure.
4. **Schema migrations** — explicit `schemaVersion` migration functions in `parseDocument` before the first breaking model change.
5. **Auth completeness** — password reset flow, email change, additional OAuth providers, rate limiting on auth.
6. **Operational** — shared rate limiter (Upstash/Redis), exporter queue/size limits, export history from the `exports` table, storage of generated files (bucket already provisioned), structured logging.
7. **Product** — cover letters, multiple CV variants per user, template gallery additions (e.g. academic two-column dates variant), CSV/JSON import, share links (opt-in, read-only).

## Open questions

- Should the exporter fetch Google Fonts at render time (pinned, cached) instead of relying only on installed Noto/Liberation, to guarantee identical metrics across hosts? Trade-off: offline/air-gapped containers vs. deterministic rendering.
- Do we store generated exports in the `exports` bucket (enables history and signed URLs) or keep exports stateless for privacy? Currently stateless.
