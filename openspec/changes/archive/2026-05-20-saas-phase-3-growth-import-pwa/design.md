## Context

The app is Next.js 16 App Router on React 19. The `(marketing)` group already renders public pages with the Sora/Inter design kit (`@/components/marketing/ui`). Staff imports follow an established pattern: `POST /api/<resource>/import`, multipart `file`, `bufferToRows` from `@/lib/excel`, org-scoped writes via `forOrg`, returning `{ created, skipped, errors }`. The client portal (Phase 2) already has `ClientPortalUser`, `ClientDocument`, and `POST/DELETE /api/clients/[id]/portal`. The root layout (`src/app/layout.js`) sets `<html>`/dark-mode and wraps everything.

## Goals / Non-Goals

**Goals:** installable PWA (staff + portal), a real Tally XML importer, indexable SEO/geo marketing pages, and the staff UI to manage portal access + documents.

**Non-Goals:** native apps, SW push, two-way/voucher-level Tally sync, additional importers.

## Decisions

### 1. PWA: a hand-written service worker, not a framework plugin
Add `public/manifest.webmanifest` (name, icons, `display: standalone`, `start_url: /`, theme color) and `public/sw.js` registered by a tiny client component `<PwaRegister/>` mounted in the root layout. The SW uses a conservative strategy: **network-first for navigations** with an offline fallback page, **stale-while-revalidate for static assets**, and **never caches `/api/*`** (avoids serving stale tenant data).
- **Why:** `next-pwa`/Serwist add build complexity and have lagged on Next 16. A ~40-line SW gives install + offline without a dependency, and excluding `/api/*` keeps multi-tenant data correctness intact.
- **Risk:** a bad SW can serve stale HTML → mitigate with network-first navigation + a versioned cache name bumped on deploy + a `skipWaiting`/`clients.claim` update flow.

### 2. PWA scope covers both lanes
One manifest at the origin root works for `/admin|/app|/portal`. `start_url` is `/` (the landing) for unauthenticated installs; an authenticated user installing from the app still lands correctly because the app/portal redirect logic already runs on navigation.
- **Trade-off:** a single manifest can't show different names for staff vs portal installs. Acceptable; the brand is the same.

### 3. Tally import parses the XML export, mapping masters → clients
`src/lib/tally.js#parseTallyXml(buffer)` extracts `LEDGER` masters (and their parent group / opening balance / GSTIN / contact) into normalized rows. `POST /api/clients/import/tally` reuses the clients-import upsert flow: dedupe by GSTIN or name within the org, generate short codes, set `openingBalance`, return `{ created, skipped, errors }`. Parsing prefers `fast-xml-parser` if available, else a minimal regex/stream fallback for the well-known Tally envelope shape.
- **Why:** Tally exports XML (`<ENVELOPE>…<TALLYMESSAGE>…<LEDGER>`), not Excel — so it needs its own parser, but the *import* half (validation, org-scoped upsert, reporting) is identical to the existing pattern and should be shared.
- **Scope:** masters/ledgers + opening balances only; vouchers/daybook are out of scope (non-goal).
- **Risk:** Tally XML dialects vary by version → parse defensively, skip-with-error per row, never fail the whole import on one bad node.

### 4. SEO pages are statically generated with `generateStaticParams`
City pages live at `(marketing)/ca-software/[city]/page.js` with `generateStaticParams()` over a curated city list in `src/lib/seo.js` (Mumbai, Delhi, Bengaluru, Chennai, Hyderabad, Pune, Ahmedabad, Kolkata, …), each emitting unique `metadata` (title/description/OG) and localized copy. Add `app/sitemap.js` and `app/robots.js` (Next's built-in conventions) enumerating marketing + city + resource URLs. The GST-deadlines and `compare/webledger` pages are hand-authored.
- **Why:** static generation = fast, indexable, zero per-request cost. Next's `sitemap`/`robots` file conventions avoid hand-maintained XML.
- **Honesty constraint:** the comparison page states only verifiable, current facts and avoids disparaging claims.

### 5. Staff portal management reuses Phase-2 APIs
The staff client view gets an "Enable portal access" action (collect/confirm email → `POST /api/clients/[id]/portal`), a "Revoke" action (`DELETE`), and a documents panel listing `ClientDocument` for the client with staff upload (a staff `GET/POST /api/clients/[id]/documents` mirroring the portal documents route but org-scoped via `forOrg`). No new portal endpoints; the portal lane is untouched.
- **Why:** the API and isolation were built and tested in Phase 2; this is the missing UI plus a staff-side documents view.

## Risks / Trade-offs

- **SW serves stale app shell / tenant data** → network-first navigations; `/api/*` never cached; versioned cache + immediate activation; document a "bump CACHE_VERSION on deploy" step.
- **Tally XML variance** → defensive per-row parsing, `{ errors[] }` reporting, transactional-per-row, dependency optional.
- **Thin/duplicate SEO pages penalized** → each city page carries genuinely localized copy + unique metadata, not just a find-replace; keep the curated list modest.
- **Comparison page accuracy/legal** → factual, sourced, non-disparaging; easy to update as competitors change.
- **Staff documents endpoint leaking across orgs** → it goes through `forOrg` like every other staff route; covered by the existing tenant-isolation guarantees.

## Migration Plan

1. PWA assets + registration (safe, inert until installed).
2. SEO pages + sitemap/robots (public, additive).
3. Tally lib + import route + UI.
4. Staff portal-management UI + staff documents endpoint.
No DB migration. Rollback = remove routes/assets; nothing in Phases 1–2 depends on these.

## Open Questions

- Provide PNG app icons now (192/512 + maskable) or placeholder from `public/logo.png`? (Assumption: generate simple icons from the existing logo; design can refine later.)
- Add `fast-xml-parser` as a dependency, or ship the minimal built-in parser? (Assumption: try to add the dependency; fall back to the built-in parser if install is unavailable.)
- City list size for launch? (Assumption: 8 metros to start.)
