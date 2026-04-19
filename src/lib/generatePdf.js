import React from 'react'
import { renderToBuffer } from '@react-pdf/renderer'
import ModernTemplate from './invoiceTemplate'
import ClassicTemplate from './templates/classicTemplate'
import ThermalTemplate from './templates/thermalTemplate'

const TEMPLATES = {
  modern:  ModernTemplate,
  classic: ClassicTemplate,
  thermal: ThermalTemplate,
}

/**
 * Generate a PDF buffer for an invoice.
 * Uses invoice.template ('modern' | 'classic' | 'thermal') to pick the layout.
 *
 * @param {Object} invoice
 * @param {number} totalPaid
 * @param {number} balance
 * @returns {Promise<Buffer>}
 */
export async function generateInvoicePdf(invoice, totalPaid = 0, balance = 0) {
  const Template = TEMPLATES[invoice.template] || ModernTemplate
  return renderToBuffer(
    React.createElement(Template, { invoice, totalPaid, balance })
  )
}

export const AVAILABLE_TEMPLATES = [
  { key: 'modern',  label: 'Modern',  description: 'Clean A4 with colour accents' },
  { key: 'classic', label: 'Classic', description: 'Traditional bordered tax-invoice' },
  { key: 'thermal', label: 'Thermal', description: '80mm POS / counter receipt' },
]
