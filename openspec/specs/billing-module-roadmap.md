# Vyapar-Style Billing Module — Roadmap

## Overview

8-phase plan to build a comprehensive Vyapar-style billing module for Bizotic CRM. Includes items catalog, enhanced party management, GST-compliant invoicing, payments, PDF generation, and analytics.

## Phase Summary

| Phase | Name | Status | Completion |
|-------|------|--------|------------|
| 1 | Enhanced Schema & Migration | **COMPLETE** | 100% |
| 2 | Items/Products Module | **COMPLETE** | ~90% |
| 3 | Enhanced Parties/Clients | **COMPLETE** | 100% |
| 4 | Core Billing API + Utilities | **COMPLETE** | 100% |
| 5 | Sale Invoice Pages | **NOT STARTED** | ~10% |
| 6 | Payments Module | **NOT STARTED** | 0% |
| 7 | PDF, Email & Expenses | **NOT STARTED** | 0% |
| 8 | Polish & Analytics | **PARTIAL** | ~25% |

## Execution Order

Phases 3 and 4 can be worked on in parallel (API + UI).
Phase 5 depends on Phase 4 utilities (gst.js, invoiceNumber.js).
Phase 6 depends on Phase 4 (Payments API).
Phase 7 depends on Phase 5 (invoice detail page for PDF button).
Phase 8 is a wrap-up phase after all others.

## Estimated Remaining Work

- ~30 new/modified files
- Phases 3-4: Foundation work (APIs + utilities)
- Phases 5-6: Core billing UI (heaviest phase)
- Phases 7-8: Polish and extras

## Reference: Vyapar Screenshots

- Screenshot 1: Parties page — master-detail layout
- Screenshot 2: Add Party form — GST & Address tabs
- Screenshot 3: Items page — Products/Services/Category/Units tabs
- Screenshot 4: Add Item form — HSN, pricing, stock
- Screenshot 5: Sale Invoices list — sidebar sub-menu, summary cards
- Screenshot 6: Estimate/Quotation page — conversion tracking
- Screenshot 7: Sale Invoice form — line items, GST, round off
- Screenshot 8: Payment-Out modal — receipt, payment type, attachment
