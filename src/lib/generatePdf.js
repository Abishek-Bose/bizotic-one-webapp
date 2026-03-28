import React from 'react'
import { renderToBuffer } from '@react-pdf/renderer'
import InvoiceTemplate from './invoiceTemplate'

/**
 * Generate a PDF buffer for an invoice.
 *
 * @param {Object} invoice - Invoice with items, client, etc.
 * @param {number} totalPaid - Total amount paid
 * @param {number} balance - Outstanding balance
 * @returns {Promise<Buffer>} PDF as a Buffer
 */
export async function generateInvoicePdf(invoice, totalPaid = 0, balance = 0) {
  const buffer = await renderToBuffer(
    React.createElement(InvoiceTemplate, { invoice, totalPaid, balance })
  )
  return buffer
}
