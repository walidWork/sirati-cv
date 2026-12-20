# Sirati — CV builder for students and junior job seekers

**Live:** https://sirati-cv.vercel.app · **Source:** https://github.com/walidWork/sirati-cv

Create a clear, single-column CV in **Arabic, French or English** (full RTL for Arabic), edit it with a live A4/Letter preview, and export it as **PDF, DOCX or plain text**.

Built with Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4, Zod 4 and Supabase (auth + Postgres + RLS). PDF rendering runs in a separate headless-Chromium service (`services/exporter`).

> **Honest positioning:** we never claim a CV "passes ATS". What this app does is produce clean, machine-readable documents: single column, real text (no images of text, no tables or text boxes), standard section headings in each language, Latin digits in Arabic CVs, and embedded fonts with `ToUnicode` maps in the PDF. **DOCX and TXT are the canonical ATS artifacts; the PDF is the human-facing one.** Many recruiters and parsers still read the PDF, so it is built to extract cleanly too — see [Known limitations](#known-limitations).

---

## Quick start (local draft mode, no accounts needed)

Requirements: **Node.js 20.9+** (developed on Node 26) and npm. Use `npm.cmd` on Windows PowerShell if script execution is restricted.

```bash
npm install
cp .env.example .env.local   # optional: leave Supabase blank to run in local draft mode
npm run dev                  # http://localhost:3000 → redirects to /fr (or your browser language)
```

To try the real accounts flow locally, start the bundled Supabase stack (Docker required) and copy its URL/keys into `.env.local` — see [Local Supabase stack](#local-supabase-stack).

With Supabase left unconfigured the app runs in **local draft mode**:

- No sign-in required; `/fr/dashboard` seeds one sample CV into `localStorage`.
- Everything (create, edit, autosave, duplicate, delete, templates, print, DOCX/TXT export) works in the browser.
- PDF export needs the exporter service below. Without it `/api/export/pdf` returns `503` and the editor shows a notice; the **Print** button still works (it opens the same standalone HTML in a new tab for the browser's print dialog).

Locales: `/fr`, `/en`, `/ar` (Arabic switches the whole UI and CV to RTL).

## Enabling Supabase (accounts + cloud storage)

1. Create a Supabase project.
2. Apply both migrations in `supabase/migrations/` (`0001_init.sql`, `0002_profiles_oauth_and_grants.sql`) with `supabase db push` or the SQL editor. They create:
   - `profiles`, `resumes`, `resume_versions`, `exports`
   - row-level security on every table (each user only sees their own rows; `exports` bucket is private and scoped by user id prefix)
   - triggers for `updated_at`, profile creation on signup (including Google `name`/`picture` metadata), and version snapshots
   - explicit grants: `anon` has no table access, authenticated users can read/update only their own profile (and cannot change `plan`), and CRUD their own CVs
3. Fill in `.env.local`:

   | Variable | Where to find it |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → API |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Project Settings → API (safe to expose) |
   | `SUPABASE_SERVICE_ROLE_KEY` | Project Settings → API. **Server-only**; used by `POST /api/account/delete` and `scripts/test-rls.mjs` |

4. In Authentication → URL Configuration, add `http://localhost:3000/auth/callback` (and your production equivalent) to the redirect URLs. Email sign-up links and Google sign-in both come back through `/auth/callback?next=…`, which exchanges the PKCE code server-side and then redirects.
5. **Google sign-in:** in Authentication → Providers → Google, enable the provider and paste the Client ID/Secret from [Google Cloud Console](https://console.cloud.google.com/apis/credentials) (OAuth client type "Web application"). Add `https://<project-ref>.supabase.co/auth/v1/callback` as the authorised redirect URI in Google Cloud. The app requests `email profile` and `prompt=select_account`.
6. Restart `npm run dev`. `/login` and `/signup` now use Supabase email + password and Google; `/dashboard`, `/editor/*` and `/settings` are guarded by `src/proxy.ts` (Next 16's middleware) and re-checked in the server layout. If Google is not configured, the button still redirects and Supabase returns a clear OAuth error to `/login?error=…`.

### Local Supabase stack

`supabase/config.jsonc` is configured for local development (ports `553xx`, Google provider reading `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` / `_SECRET`, no email confirmations). On a machine with Docker:

```bash
npx supabase start          # applies supabase/migrations/*, prints API URL + anon/service keys
# put API_URL, ANON_KEY and SERVICE_ROLE_KEY into .env.local
npm run dev
```

Google sign-in against the local stack needs real Google credentials exported before `supabase start` (the demo values only exercise the redirect chain, not Google's consent screen). Stop the stack with `npx supabase stop`.

## PDF export service (headless Chromium)

PDF is rendered by a tiny Node service that loads the same standalone HTML as the on-screen preview and prints it with Chromium (`preferCSSPageSize: true`, honouring the `@page` size/margins from the template).

```bash
# Locally
cd services/exporter
npm install
npx playwright install chromium
EXPORTER_SECRET=dev-secret PORT=8080 npm start

# Or with Docker (bundles Chromium + Noto/Liberation fonts)
docker build -t sirati-exporter services/exporter
docker run --rm -p 8080:8080 -e EXPORTER_SECRET=dev-secret sirati-exporter
```

Then set in `.env.local`:

```
EXPORTER_URL=http://localhost:8080
EXPORTER_SECRET=dev-secret
```

- `GET /health` → `{"ok":true}`
- `POST /render` with `{"html":"..."}` and header `x-export-secret` → `application/pdf`. Requests without the matching secret get `401`; bodies over 2 MB get `413`.
- Local development can point at an installed browser instead of Playwright's download: `CHROMIUM_EXECUTABLE=/path/to/chrome`. The Dockerfile uses `mcr.microsoft.com/playwright:v1.66.0-noble` (browser bundled) and installs `fonts-noto-core`, `fonts-liberation`, `fonts-dejavu-core`, `fonts-noto-color-emoji`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Next dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | `tsc --noEmit` |
| `node scripts/test-rls.mjs` | Two-user auth + RLS smoke test against a running Supabase stack (needs `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`; creates and deletes its own users) |

## Project map

```
src/
  app/
    [locale]/
      (marketing)/            landing page + /templates (static mini previews)
      (auth)/login, signup    Supabase email/password + Google forms (local-mode notice when unconfigured)
      (app)/layout.tsx        app shell, server-side auth gate
      (app)/dashboard         list, create, duplicate, delete CVs
      (app)/editor/[id]       step-by-step editor + live preview + exports
      (app)/settings          language preference, sign out, delete account
      print/[id]              standalone print view for a saved CV
      layout.tsx              root layout: <html lang dir>, fonts, inlined resume CSS
    api/export/[format]       POST → pdf | docx | txt (rate-limited, schema-validated)
    api/render                POST → standalone HTML (used by Print)
    api/account/delete        POST → deletes the signed-in user (service role)
    auth/callback             PKCE code exchange for email links + Google, error redirects
  components/                 UI primitives, editor client, preview pane, dashboard, auth form…
  components/editor/          step model + validation, step rail, personal/summary/section/design steps
  lib/
    i18n/                     flat-key dictionaries (fr/en/ar) + typed t()
    resume/                   Zod schema, presets, sample content, repo (local + Supabase)
    export/                   standalone HTML renderer, DOCX builder, TXT builder, PDF client
    supabase/                 browser/server clients, config check
  templates/                  Classic, Compact, Modern templates + shared CSS (RESUME_CSS)
  proxy.ts                    locale redirect, Supabase session refresh, route guards
supabase/migrations/         0001_init.sql, 0002_profiles_oauth_and_grants.sql
supabase/config.jsonc         local stack (ports 553xx, Google provider, redirect URLs)
scripts/test-rls.mjs          two-user RLS/auth verification
services/exporter/            Chromium PDF service (server.mjs, Dockerfile)
```

### How the pieces fit

- **One source of truth for content:** the whole CV is a single JSON document validated by `src/lib/resume/schema.ts` (Zod). Sections share one item shape; which fields are shown for a section type is driven by `SECTION_META` in `presets.ts`. Presets (`student`, `junior`, `academic`) pick the default section set.
- **Templates are code, not database rows:** `src/templates/registry.tsx` maps `classic | compact | modern` to React components. All sizing lives in one plain-CSS string, `RESUME_CSS` (`templates/resumeStyles.ts`), injected into the app layout and inlined into exported HTML — so the preview, the print tab and the PDF use identical CSS.
  - **Classic** — reference-inspired academic layout: serif headings, ALL-CAPS section titles, dates in a start-side gutter (CSS grid, DOM order date → entry), A4 default with a Letter option.
  - **Compact** — one-page student workhorse: sans-serif, dates inline, tighter spacing.
  - **Modern** — accent colour, rule and colour-coded section headings, still single column.
- **RTL:** the Arabic UI and Arabic CVs set `dir="rtl"`. Letter-spacing is disabled in RTL (it breaks Arabic joining), dates/phones/URLs are isolated with `direction: ltr; unicode-bidi: isolate` so they don't flip, hyphenation is off, Arabic uses Noto Naskh/Sans Arabic, and CV dates always use Latin digits (`ar-MA-u-nu-latn`) for machine parsing.
- **WYSIWYG preview:** `PreviewPane` renders the real template unscaled inside a `transform: scale()` box, measures the content height with `ResizeObserver` and estimates the page count. Landing/templates thumbnails (`MiniPreview`) are static server-rendered previews scaled with a container query.
- **Exports:** `POST /api/export/[format]` accepts `{ title?, locale, templateId, document }`, validates it with `exportRequestSchema`, and:
  - `txt` → `buildTxt` (plain text, sections and `- ` bullets, UTF-8)
  - `docx` → `buildDocx` (real Word styles, bullet numbering, RTL-aware runs/section for Arabic, A4 or Letter page size)
  - `pdf` → `renderStandaloneHtml` → exporter service. `503 {"error":"EXPORTER_UNAVAILABLE"}` when `EXPORTER_URL` is unset.
  - Exports are stateless (no auth or DB write required) and rate-limited in memory (12/min per IP per instance).
- **Editor (step-by-step):** steps are derived from the document in a fixed order — personal details, profile, education, experience, projects, skills, languages, any extra sections, then design & settings (template, CV language, paper, date style, accent, text size, add-section). The horizontal step rail shows each step's status (done ✓ / needs attention / not started) and allows free navigation. **Next** validates the current step (required name + email, email/phone/URL formats, end date on or after start date, start date required when an end date is set; blank untouched entries never block) and focuses the first invalid field; **Back** and the rail are free. Entries and sections can be reordered with up/down buttons; each section can be renamed, hidden, deleted or re-added from the design step. On mobile the form and preview switch with a Content / Preview toggle and the Back / Next footer stays pinned to the bottom; the step rail scrolls horizontally. Directional icons mirror in RTL and the preview sits beside the form (on the right in RTL).
- **Autosave:** the editor saves 700 ms after the last change through the repo (`localStorage` or Supabase), with a saved / saving / error indicator. Pending edits are flushed immediately when leaving via **My CVs**, **Done**, when the tab becomes hidden, and when the editor unmounts, so nothing typed just before leaving is lost.

## Verified behaviour

Checked against the production build (`npm run build && npm run start`) with a real browser, a local Supabase stack and the exporter running:

- **Auth + RLS (`node scripts/test-rls.mjs`: 26/26):** two distinct users sign up with email + password; the profile trigger fills `full_name` from metadata; each user creates several CVs; unfiltered reads show only own rows; user A cannot read, update, delete, insert-for or transfer user B's CV; A cannot read or update B's profile and cannot change `plan`; anonymous requests are denied; service role bypasses RLS; deleting auth users cascades to profiles and CVs.
- **Browser auth E2E (24/24):** two users in separate browser contexts reach the dashboard, see only their own CVs, and opening another user's editor URL shows "Page introuvable"; signed-out visits redirect to `/login?next=…`; sign-out/sign-in with email + password works; a wrong password shows the invalid-credentials message; the Google button performs Supabase `/auth/v1/authorize?provider=google` with PKCE `S256`, returns to `/auth/callback?next=/fr/dashboard`, and Supabase redirects to Google with `client_id`, `redirect_uri`, `scope=email profile`, `prompt=select_account` and `state`; a cancelled consent (`error=access_denied`) redirects to login with a localized message. (Real Google consent was not completed here — the local stack uses demo Google credentials.)
- **Editor E2E (105/105):** step order and fresh statuses; Next is blocked on missing name/email, malformed email/phone and reversed dates with inline messages and focus on the first invalid field; entries and sections reorder in the live preview; optional empty sections do not block; adding a section creates and opens its step; reload restores all content, order, template and step statuses; switching CV language to Arabic makes the preview RTL and translates default headings; the Arabic UI is fully RTL (mirrored form/preview split, RTL step rail, Arabic step counter, no horizontal overflow); English UI works; typing then leaving via **My CVs** or **Done** within the debounce window still saves to the database (verified with service-role queries); mobile 390 × 844 shows the Content/Preview switch, blocks invalid Next, pins the footer, fits every step without horizontal overflow and scrolls the rail.
- `/fr`, `/ar`, `/en` render (Arabic in RTL), `/` redirects by `Accept-Language` cookie/header, unknown locales 404, `/en/templates` lists all three templates with static previews.
- Export TXT and PDF from the editor buttons (downloads named after the candidate); DOCX is a valid OOXML package with bullet numbering, A4 page size, `w:bidi` and Arabic text for an Arabic CV; TXT is valid UTF-8.
- PDFs: A4 (595 × 842 pt), embedded subset fonts with `/ToUnicode`; French text extracts cleanly (`Étudiante`, `données`…), dates stay `09/2024 – …`.
- Print button opens the standalone HTML in a new tab; the exporter rejects requests without the secret (`401`); without `EXPORTER_URL` the PDF route returns `503`.
- No console errors or hydration warnings on landing, templates, dashboard, editor, login/signup, settings.

## Known limitations

- **Arabic PDF text extraction:** Chromium maps shaped Arabic glyphs to contextual presentation forms (`\uFExx`) in the PDF's `ToUnicode` map, so extractors return presentation-form characters rather than base letters. The PDF still embeds the fonts correctly; for Arabic ATS submissions use the **DOCX** or **TXT** export, which contain normal Unicode Arabic. Other PDF quirks to expect: visual order of mixed LTR/RTL runs in extraction depends on the parser.
- **Preview pagination is approximate.** The editor counts `ceil(contentHeight / pageHeight)` and shows page-boundary guides; it ignores the `@page` margins and `break-inside: avoid`, so the real PDF/DOCX page count can differ slightly (typically ±1 page). The exported file is the source of truth.
- **DOCX/TXT don't reproduce the template visually.** They follow a standard single-column structure (headings, date lines, bullets) intentionally; the template only affects the PDF and the on-screen preview. DOCX uses Arial (with complex-script font fallback) so it opens cleanly in Word, LibreOffice and Google Docs.
- **PDF fonts depend on the exporter host.** The standalone HTML loads no web fonts; the Docker image provides Noto (Arabic) and Liberation (Times/Arial metric-compatible). Running the exporter on a machine without those fonts (e.g. Windows local dev) substitutes local fonts, so metrics can differ slightly from the container. The app UI itself loads Inter / Source Serif 4 / IBM Plex Sans Arabic from Google Fonts, with system fallbacks offline.
- **Local draft mode** stores CVs only in that browser's `localStorage` (key `sirati.resumes.v1`): no sync, no server backup, and clearing site data removes them. Accounts and cloud storage require Supabase.
- **Rate limiting** is per process and in-memory; use a shared store when running more than one instance.
- **Auth scope:** email + password and Google OAuth (PKCE) are implemented; there is no password-reset UI yet (Supabase's dashboard or hosted pages can be used). Sign-up email confirmation depends on your Supabase Auth settings. Account deletion needs `SUPABASE_SERVICE_ROLE_KEY`. Real Google consent requires your own Google Cloud OAuth client; the bundled local config uses placeholder credentials, so only the redirect chain and callback error path were verified in the browser.
- **OAuth callback on localhost:** Supabase's local Google provider redirects back to `http://127.0.0.1:55321/auth/v1/callback`, so the Google Cloud redirect URI for local testing must match your stack's callback URL.
- **Schema migrations:** documents are stored with `schemaVersion`; there is no migration runner yet beyond the create/read validation in `parseDocument`.
- **Not in the MVP:** AI writing, cover letters, LinkedIn import, public share links, ATS scoring, payments, profile photo (the setting exists but templates do not render it).

## Next steps (post-MVP)

See `PLAN.md` for the roadmap: real-time pagination measurement, template-aware DOCX section styling, document schema migrations, password reset / email change, shared rate limiting and export history UI.
