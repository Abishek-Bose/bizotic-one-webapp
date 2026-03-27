# Phase 1 — Enhanced Schema & Migration

**Status:** COMPLETE
**Goal:** Upgrade Client model + add all new models (Item, Invoice, Payment, Expense, etc.)

## What was done

- Added enums: InvoiceStatus, GstType, DocumentType, PaymentDirection
- Upgraded Client model with: gstin, gstRegistrationType, state, email, phone, billingAddress, shippingAddress, creditLimit, openingBalance
- Added Item model (name, type, hsnCode, unit, category, itemCode, imageUrl, pricing fields, stock fields)
- Added ItemCategory model (name unique)
- Added ItemUnit model (name unique, shortName)
- Added Invoice model (invoiceNumber, clientId, createdById, documentType, status, gstType, paymentMode, stateOfSupply, totals, dates, notes, pdfUrl, imageUrl)
- Added InvoiceItem model (invoiceId, itemId, description, hsnCode, qty, unit, rate, tax fields, total)
- Added Payment model (invoiceId, clientId, amount, mode, direction, receiptNo, reference, description, attachmentUrl)
- Added Expense model (userId, category, amount, date, description, receiptUrl)
- Added RecurringInvoice model (invoiceId, interval, nextDate, active, lastGenerated)
- All back-relations wired up
- Migration run successfully

## Files modified

- `prisma/schema.prisma`
- `prisma/migrations/20260312093301_add_activity_log/`
- `prisma/migrations/20260322165911_add_billing_module/`
