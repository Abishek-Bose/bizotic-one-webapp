## 1. PWA (installable)

- [x] 1.1 Add `public/manifest.webmanifest` (name "Bizotic One", short_name, standalone, start_url `/`, theme/background colors, icons 192/512 + maskable)
- [x] 1.2 Generate app icons into `public/` (192, 512, maskable) from the existing logo
- [x] 1.3 Add `public/sw.js`: versioned cache, network-first for navigations with offline fallback, stale-while-revalidate for static assets, bypass all `/api/*`, `skipWaiting` + `clients.claim`
- [x] 1.4 Add `(marketing)` or root `offline` fallback route/page served by the SW when offline
- [x] 1.5 Create `src/components/PwaRegister.js` ('use client') that registers `/sw.js`; mount it in `src/app/layout.js` and add the manifest `<link>` + theme-color meta
- [ ] 1.6 Verify: app installs, launches standalone, offline navigation shows the fallback, `/api/*` never served from cache

## 2. Tally importer

- [x] 2.1 Add `fast-xml-parser` dependency (fallback: minimal built-in parser if install unavailable)
- [x] 2.2 Create `src/lib/tally.js#parseTallyXml(buffer)` → normalized rows from `LEDGER` masters (name, parent group, GSTIN, contact, openingBalance)
- [x] 2.3 Create `POST /api/clients/import/tally`: auth + client-create permission, `forOrg` upsert reusing the clients-import flow (dedupe by GSTIN/name, generate short codes, set openingBalance), return `{ created, skipped, errors }`
- [x] 2.4 Add a "Import from Tally (.xml)" control to the staff clients page (upload + result summary), alongside the existing Excel import
- [ ] 2.5 Verify with a sample Tally XML: clients created, opening balances set, duplicates skipped, malformed node reported not fatal, all rows org-scoped

## 3. SEO + geo landing pages

- [x] 3.1 Create `src/lib/seo.js`: curated city list (8 metros) + metadata helpers
- [x] 3.2 `(marketing)/ca-software/[city]/page.js` with `generateStaticParams()` + per-city `generateMetadata()` and localized copy; `notFound()` for unknown cities
- [x] 3.3 `(marketing)/gst-deadlines/page.js`: current GST filing deadlines resource page (static)
- [x] 3.4 `(marketing)/compare/webledger/page.js`: factual, non-disparaging comparison page
- [x] 3.5 `src/app/sitemap.js` enumerating marketing + city + resource URLs; `src/app/robots.js` (allow public marketing, disallow `/admin /app /portal /api`)
- [x] 3.6 Ensure each marketing page exports `metadata`/`generateMetadata` with title, description and OpenGraph
- [x] 3.7 Verify: city pages render with unique metadata, sitemap/robots resolve, unknown city 404s

## 4. Staff portal management

- [x] 4.1 Staff client view: "Enable portal access" action (email confirm → `POST /api/clients/[id]/portal`) and "Revoke" (`DELETE`), showing current portal status
- [x] 4.2 Create `GET/POST /api/clients/[id]/documents` (staff, `forOrg`-scoped) to list and upload `ClientDocument`s for a client (mirrors the portal documents route, org-scoped)
- [x] 4.3 Documents panel on the staff client view: list (incl. client-uploaded) + staff upload to S3
- [ ] 4.4 Verify: enable→invite email, revoke disables login, staff upload appears in the client's portal, all org-scoped

## 5. Verification

- [x] 5.1 `npm run build` passes; `npm run lint` no new errors
- [x] 5.2 Re-run `scripts/test_tenant_isolation.js` and `scripts/test_portal_isolation.js` — still green (no regressions)
- [ ] 5.3 Manual smoke: install PWA, run a Tally import, open a city page, enable a client's portal + upload a doc as staff
