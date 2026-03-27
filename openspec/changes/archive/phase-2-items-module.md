# Phase 2 — Items/Products Module

**Status:** COMPLETE (~90%)
**Goal:** Full item catalog with Vyapar-style master-detail UI

## What was done

- `src/app/api/items/route.js` — GET (list, filter by type/category) + POST (create item)
- `src/app/api/items/[id]/route.js` — GET (detail + invoice history) / PUT / DELETE
- `src/app/api/items/categories/route.js` + `[id]/route.js` — CRUD for item categories
- `src/app/api/items/units/route.js` + `[id]/route.js` — CRUD for item units
- `src/app/(admin)/admin/items/page.js` — Admin Items page (master-detail layout)
- `src/app/(bdm)/bdm/items/page.js` — BDM Items page
- `src/components/billing/AddItemForm.js` — Add/edit item form with pricing, HSN, tax, stock
- Sidebar updated with "Items" link

## Minor remaining

- Verify sidebar link is working for both admin and BDM roles
