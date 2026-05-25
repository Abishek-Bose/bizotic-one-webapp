## Why

Phases 1–2 made Bizotic One a sellable, multi-tenant SaaS with lead capture, trials and a client portal. Phase 3 drives **acquisition** (SEO/geo pages), lowers **switching cost** (Tally import — the migration blocker for firms on legacy desktop tools), improves **retention/reach** (installable PWA on phones), and closes the one remaining Phase-2 UI gap (staff control to enable the client portal). All four are additive and reuse existing primitives (`forOrg`, the import pattern, the marketing route group, S3/SES).

## What Changes

- **PWA (installable)** — add `public/manifest.webmanifest`, icons, a service worker registered app-wide, and an offline fallback. Both the staff app and the client portal become installable to the home screen on Android/iOS. No native build.
- **Tally importer** — `POST /api/clients/import/tally` (and ledger/invoice variants) that parses a Tally XML export via a new `src/lib/tally.js`, maps masters/ledgers to `Client`s (and optionally opening balances), and reports created/skipped/errors — reusing the existing org-scoped import pattern. A staff import UI under the clients page accepts a `.xml` upload.
- **SEO + geo landing pages** — `(marketing)` gains programmatic city pages (`/ca-software/[city]`), a monthly **GST deadlines** resource page, a **Bizotic vs WebLedger** comparison page, plus `sitemap.xml`, `robots.txt`, and per-page metadata/OpenGraph so the pages are indexable.
- **Staff portal-access UI** — on the staff client view, an "Enable portal access / invite" control wired to the existing `POST/DELETE /api/clients/[id]/portal`, plus a documents panel so staff can see/upload `ClientDocument`s for a client. **BREAKING**: none — purely additive UI + new public routes.

## Capabilities

### New Capabilities
- `pwa-installable`: web app manifest, service worker, offline shell, install affordance — for both staff app and portal.
- `tally-import`: parse Tally XML and import clients/ledgers (and opening balances) into the caller's org.
- `marketing-seo`: geo city pages, GST-deadlines page, comparison page, sitemap/robots/metadata.
- `staff-portal-management`: staff UI to enable/revoke + invite client portal access and manage client documents.

### Modified Capabilities
- (none — `client-portal` and `marketing-site` specs are unchanged; this adds new sibling capabilities.)

## Impact

- **New libs**: `src/lib/tally.js` (XML → rows), `src/lib/seo.js` (city list, metadata helpers), `public/sw.js` (service worker), `src/components/PwaRegister.js`.
- **Schema**: none (reuses `Client`, `ClientPortalUser`, `ClientDocument`). Tally opening balances write to existing `Client.openingBalance`.
- **Routes**: `(marketing)/ca-software/[city]`, `(marketing)/gst-deadlines`, `(marketing)/compare/webledger`, `app/sitemap.js`, `app/robots.js`; `api/clients/import/tally`; staff client UI changes.
- **Config**: `src/app/layout.js` (manifest link + `<PwaRegister/>`); `next.config.mjs` if SW headers needed. **Env**: none required (optional dependency `fast-xml-parser` for Tally, else a minimal built-in parser).

## Non-goals

- Native iOS/Android apps, push notifications via the SW (install + offline only this phase).
- Two-way Tally sync or importing full voucher-level accounting (Phase 3 imports masters/ledgers + opening balances, not the full daybook).
- WhatsApp broadcast community, Zoho/bank-statement importers (later phases).
