import React from 'react'
import { Document, Page, Text, View, Image, StyleSheet } from '@react-pdf/renderer'

// --- Design tokens ---------------------------------------------------------
// Single source of truth for colours, borders, typography. Match the
// professional reference layout: outer frame + section boxes, no accent
// colour, two greys for borders (heavy + hairline), three font sizes.

const ink = '#111827'
const ink2 = '#374151'
const labelGray = '#6B7280'
const borderHeavy = '#1F2937'
const borderHairline = '#E5E7EB'
const headerFill = '#F3F4F6'
const totalFill = '#F9FAFB'

const s = StyleSheet.create({
  page: { padding: 28, fontSize: 9, fontFamily: 'Helvetica', color: ink },

  // Title above the frame
  title: { fontSize: 15, fontFamily: 'Helvetica-Bold', textAlign: 'center', letterSpacing: 0.4, marginBottom: 6, color: ink },

  // Outer frame wrapping the whole body
  frame: { borderWidth: 0.75, borderColor: borderHeavy },

  // Header band (logo+company | invoice meta)
  headerBand: { flexDirection: 'row', borderBottomWidth: 0.75, borderColor: borderHeavy },
  headerLeft: { width: '60%', padding: 10, borderRightWidth: 0.5, borderColor: borderHeavy, flexDirection: 'row', gap: 10 },
  headerRight: { width: '40%' },
  logo: { width: 70, height: 70, objectFit: 'contain' },
  companyName: { fontSize: 11, fontFamily: 'Helvetica-Bold', marginBottom: 2, color: ink },
  companyLine: { fontSize: 8.5, color: ink2, lineHeight: 1.4 },
  metaRow: { flexDirection: 'row', borderBottomWidth: 0.5, borderColor: borderHairline, paddingVertical: 6, paddingHorizontal: 10 },
  metaRowLast: { flexDirection: 'row', paddingVertical: 6, paddingHorizontal: 10 },
  metaLabel: { width: '45%', fontSize: 8.5, fontFamily: 'Helvetica-Bold', color: labelGray },
  metaValue: { width: '55%', fontSize: 9, fontFamily: 'Helvetica-Bold', color: ink, textAlign: 'right' },

  // Bill-To band
  billBand: { flexDirection: 'row', borderBottomWidth: 0.75, borderColor: borderHeavy },
  billCol: { padding: 10, flex: 1 },
  billDivider: { borderRightWidth: 0.5, borderColor: borderHeavy },
  sectionLabel: { fontSize: 8, fontFamily: 'Helvetica-Bold', color: labelGray, letterSpacing: 0.5, marginBottom: 4 },
  partyName: { fontSize: 10.5, fontFamily: 'Helvetica-Bold', color: ink, marginBottom: 2 },
  partyLine: { fontSize: 9, color: ink2, lineHeight: 1.4 },

  // Items table
  itemsHeader: { flexDirection: 'row', backgroundColor: headerFill, borderBottomWidth: 0.5, borderColor: borderHeavy },
  itemsHeaderCell: { fontSize: 8.5, fontFamily: 'Helvetica-Bold', color: ink, paddingVertical: 8, paddingHorizontal: 6, letterSpacing: 0.3 },
  itemsRow: { flexDirection: 'row', borderBottomWidth: 0.5, borderColor: borderHairline, alignItems: 'flex-start' },
  itemsCell: { fontSize: 9, color: ink, paddingVertical: 7, paddingHorizontal: 6 },
  itemsTotalRow: { flexDirection: 'row', backgroundColor: totalFill, borderTopWidth: 0.5, borderColor: borderHeavy },
  itemsTotalCell: { fontSize: 9.5, fontFamily: 'Helvetica-Bold', color: ink, paddingVertical: 8, paddingHorizontal: 6 },
  itemHsn: { fontSize: 8, color: labelGray, marginTop: 2 },

  // Items column widths — sum to 100
  cHash: { width: '5%' },
  cItem: { width: '40%' },
  cQty: { width: '8%', textAlign: 'center' },
  cUnit: { width: '8%', textAlign: 'center' },
  cPrice: { width: '14%', textAlign: 'right' },
  cGst: { width: '10%', textAlign: 'right' },
  cAmount: { width: '15%', textAlign: 'right' },

  // GST summary table — sits below items, right-aligned
  taxBand: { flexDirection: 'row', borderBottomWidth: 0.75, borderColor: borderHeavy },
  taxBoxLeft: { width: '40%', borderRightWidth: 0.5, borderColor: borderHeavy },
  taxBox: { width: '60%' },
  taxHeaderRow: { flexDirection: 'row', backgroundColor: totalFill, borderBottomWidth: 0.5, borderColor: borderHairline },
  taxHeaderCell: { fontSize: 7.5, fontFamily: 'Helvetica-Bold', color: labelGray, paddingVertical: 5, paddingHorizontal: 4, letterSpacing: 0.3 },
  taxRow: { flexDirection: 'row', borderBottomWidth: 0.5, borderColor: borderHairline },
  taxCell: { fontSize: 8, color: ink, paddingVertical: 5, paddingHorizontal: 4 },
  taxTotalRow: { flexDirection: 'row', borderTopWidth: 0.5, borderColor: borderHeavy },
  taxTotalCell: { fontSize: 8.5, fontFamily: 'Helvetica-Bold', color: ink, paddingVertical: 5, paddingHorizontal: 4 },
  // Tax columns
  txHsn: { width: '20%' },
  txTaxable: { width: '20%', textAlign: 'right' },
  txRate: { width: '10%', textAlign: 'center' },
  txAmt: { width: '15%', textAlign: 'right' },
  txTotal: { width: '20%', textAlign: 'right' },
  // IGST variant uses fewer columns
  txHsnI: { width: '25%' },
  txTaxableI: { width: '25%', textAlign: 'right' },
  txRateI: { width: '15%', textAlign: 'center' },
  txAmtI: { width: '20%', textAlign: 'right' },
  txTotalI: { width: '15%', textAlign: 'right' },

  // Words + payment mode (left col of right-side amounts band)
  wordsBox: { padding: 10 },
  paymentModeText: { fontSize: 10, fontFamily: 'Helvetica-Bold', color: ink, marginTop: 2 },
  wordsValue: { fontSize: 9.5, color: ink, marginTop: 2, lineHeight: 1.4 },

  // Amounts box (right col)
  amountsBox: {},
  amtRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, paddingHorizontal: 10, borderBottomWidth: 0.5, borderColor: borderHairline },
  amtRowLast: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, paddingHorizontal: 10 },
  amtLabel: { fontSize: 9, color: ink2 },
  amtValue: { fontSize: 9, fontFamily: 'Helvetica-Bold', color: ink },
  amtTotalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, paddingHorizontal: 10, borderTopWidth: 0.5, borderBottomWidth: 0.5, borderColor: borderHeavy, backgroundColor: totalFill },
  amtTotalLabel: { fontSize: 10, fontFamily: 'Helvetica-Bold', color: ink },
  amtTotalValue: { fontSize: 10.5, fontFamily: 'Helvetica-Bold', color: ink },

  // Footer trio (bank+QR | terms | signature)
  footerBand: { flexDirection: 'row' },
  footerCol: { padding: 10 },
  footerColDivider: { borderRightWidth: 0.5, borderColor: borderHeavy },
  bankRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  qrImage: { width: 70, height: 70, objectFit: 'contain' },
  bankField: { marginBottom: 6 },
  bankLabel: { fontSize: 8, color: labelGray, marginBottom: 1 },
  bankValue: { fontSize: 8.5, fontFamily: 'Helvetica-Bold', color: ink, lineHeight: 1.35 },
  termsBody: { fontSize: 8.5, color: ink2, lineHeight: 1.45 },
  signatureFor: { fontSize: 9.5, fontFamily: 'Helvetica-Bold', color: ink, textAlign: 'right' },
  signatureImage: { width: 100, height: 50, objectFit: 'contain', alignSelf: 'flex-end', marginVertical: 8 },
  signaturePlaceholder: { height: 60 },
  signatureLabel: { fontSize: 9, color: ink2, textAlign: 'right' },
})

const DOC_TITLES = {
  SALE_INVOICE: 'Tax Invoice',
  ESTIMATE: 'Estimate / Quotation',
  PROFORMA: 'Proforma Invoice',
  CREDIT_NOTE: 'Credit Note',
  DELIVERY_CHALLAN: 'Delivery Challan',
  SALE_ORDER: 'Sale Order',
}

function formatCurrency(amount) {
  if (amount == null) return '0.00'
  return Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatDateIN(d) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Kolkata' })
}

function numberToWords(num) {
  if (num === 0) return 'Zero Rupees only'
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

  function twoDigit(n) {
    if (n < 20) return ones[n]
    return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '')
  }

  function convert(n) {
    if (n === 0) return ''
    if (n < 100) return twoDigit(n)
    if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + twoDigit(n % 100) : '')
    if (n < 100000) return convert(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + convert(n % 1000) : '')
    if (n < 10000000) return convert(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + convert(n % 100000) : '')
    return convert(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + convert(n % 10000000) : '')
  }

  const rupees = Math.floor(Math.abs(num))
  const paise = Math.round((Math.abs(num) - rupees) * 100)
  let result = convert(rupees) + ' Rupees'
  if (paise > 0) result += ' and ' + convert(paise) + ' Paise'
  return result + ' only'
}

export default function InvoiceTemplate({ invoice, totalPaid = 0, balance = 0 }) {
  const title = DOC_TITLES[invoice.documentType] || 'Invoice'

  // Build tax summary grouped by HSN. Skips the rendering entirely when no
  // items have GST (estimates / non-tax docs) so we don't show an empty box.
  const taxSummary = {}
  let hasTax = false
  if (invoice.items) {
    for (const item of invoice.items) {
      const hsn = item.hsnCode || '-'
      if (!taxSummary[hsn]) {
        taxSummary[hsn] = { hsn, taxableAmount: 0, cgstRate: 0, cgstAmt: 0, sgstRate: 0, sgstAmt: 0, igstRate: 0, igstAmt: 0, totalTax: 0 }
      }
      const taxable = item.total - (item.cgst || 0) - (item.sgst || 0) - (item.igst || 0)
      taxSummary[hsn].taxableAmount += taxable
      taxSummary[hsn].cgstAmt += item.cgst || 0
      taxSummary[hsn].sgstAmt += item.sgst || 0
      taxSummary[hsn].igstAmt += item.igst || 0
      const rowTax = (item.cgst || 0) + (item.sgst || 0) + (item.igst || 0)
      taxSummary[hsn].totalTax += rowTax
      if (rowTax > 0) hasTax = true
      if (item.taxPercent > 0) {
        if (invoice.gstType === 'IGST') {
          taxSummary[hsn].igstRate = item.taxPercent
        } else {
          taxSummary[hsn].cgstRate = item.taxPercent / 2
          taxSummary[hsn].sgstRate = item.taxPercent / 2
        }
      }
    }
  }
  const taxRows = Object.values(taxSummary)
  const isIgst = invoice.gstType === 'IGST'

  const totalQty = (invoice.items || []).reduce((sum, i) => sum + (i.qty || 0), 0)

  // Bank block visibility — only render the column if any field is set.
  const hasBank = invoice.bankName || invoice.bankAccountNo || invoice.bankIfsc
  const hasQr = !!invoice.upiQrUrl

  return (
    <Document>
      <Page size="A4" style={s.page}>
        <Text style={s.title}>{title}</Text>

        <View style={s.frame}>
          {/* ── Header: company on the left, invoice meta on the right ── */}
          <View style={s.headerBand}>
            <View style={s.headerLeft}>
              {invoice.logoUrl ? <Image src={invoice.logoUrl} style={s.logo} /> : null}
              <View style={{ flex: 1 }}>
                <Text style={s.companyName}>{invoice.companyName || 'Company Name'}</Text>
                {invoice.companyAddress ? <Text style={s.companyLine}>{invoice.companyAddress}</Text> : null}
                {invoice.companyPhone ? <Text style={s.companyLine}>Phone: {invoice.companyPhone}</Text> : null}
                {invoice.companyEmail ? <Text style={s.companyLine}>Email: {invoice.companyEmail}</Text> : null}
                {invoice.companyState ? <Text style={s.companyLine}>State: {invoice.companyState}</Text> : null}
              </View>
            </View>
            <View style={s.headerRight}>
              <View style={s.metaRow}>
                <Text style={s.metaLabel}>INVOICE NO.</Text>
                <Text style={s.metaValue}>{invoice.invoiceNumber}</Text>
              </View>
              <View style={s.metaRow}>
                <Text style={s.metaLabel}>DATE</Text>
                <Text style={s.metaValue}>{formatDateIN(invoice.invoiceDate)}</Text>
              </View>
              {invoice.dueDate ? (
                <View style={s.metaRow}>
                  <Text style={s.metaLabel}>DUE DATE</Text>
                  <Text style={s.metaValue}>{formatDateIN(invoice.dueDate)}</Text>
                </View>
              ) : null}
              {invoice.companyGstin ? (
                <View style={s.metaRow}>
                  <Text style={s.metaLabel}>GSTIN</Text>
                  <Text style={s.metaValue}>{invoice.companyGstin}</Text>
                </View>
              ) : null}
              {invoice.stateOfSupply ? (
                <View style={s.metaRowLast}>
                  <Text style={s.metaLabel}>PLACE OF SUPPLY</Text>
                  <Text style={s.metaValue}>{invoice.stateOfSupply}</Text>
                </View>
              ) : (
                invoice.companyPan ? (
                  <View style={s.metaRowLast}>
                    <Text style={s.metaLabel}>PAN</Text>
                    <Text style={s.metaValue}>{invoice.companyPan}</Text>
                  </View>
                ) : null
              )}
            </View>
          </View>

          {/* ── Bill To ── */}
          <View style={s.billBand}>
            <View style={[s.billCol]}>
              <Text style={s.sectionLabel}>BILL TO</Text>
              <Text style={s.partyName}>{invoice.client?.clientName || ''}</Text>
              {invoice.client?.billingAddress ? <Text style={s.partyLine}>{invoice.client.billingAddress}</Text> : null}
              {invoice.client?.phone ? <Text style={s.partyLine}>Contact No.: {invoice.client.phone}</Text> : null}
              {invoice.client?.email ? <Text style={s.partyLine}>Email: {invoice.client.email}</Text> : null}
              {invoice.client?.gstin ? <Text style={s.partyLine}>GSTIN: {invoice.client.gstin}</Text> : null}
              {invoice.client?.state ? <Text style={s.partyLine}>State: {invoice.client.state}</Text> : null}
            </View>
          </View>

          {/* ── Items table ── */}
          <View style={s.itemsHeader}>
            <Text style={[s.itemsHeaderCell, s.cHash]}>#</Text>
            <Text style={[s.itemsHeaderCell, s.cItem]}>ITEM NAME</Text>
            <Text style={[s.itemsHeaderCell, s.cQty]}>QTY</Text>
            <Text style={[s.itemsHeaderCell, s.cUnit]}>UNIT</Text>
            <Text style={[s.itemsHeaderCell, s.cPrice]}>PRICE/UNIT</Text>
            {hasTax ? <Text style={[s.itemsHeaderCell, s.cGst]}>GST</Text> : null}
            <Text style={[s.itemsHeaderCell, s.cAmount]}>AMOUNT</Text>
          </View>
          {invoice.items?.map((item, idx) => (
            <View key={item.id || idx} style={s.itemsRow}>
              <Text style={[s.itemsCell, s.cHash]}>{idx + 1}</Text>
              <View style={[s.cItem, { paddingVertical: 7, paddingHorizontal: 6 }]}>
                <Text style={{ fontSize: 9, color: ink }}>{item.description}</Text>
                {item.hsnCode ? <Text style={s.itemHsn}>HSN/SAC: {item.hsnCode}</Text> : null}
              </View>
              <Text style={[s.itemsCell, s.cQty]}>{item.qty}</Text>
              <Text style={[s.itemsCell, s.cUnit]}>{item.unit || 'Nos'}</Text>
              <Text style={[s.itemsCell, s.cPrice]}>{formatCurrency(item.rate)}</Text>
              {hasTax ? (
                <Text style={[s.itemsCell, s.cGst]}>
                  {formatCurrency((item.cgst || 0) + (item.sgst || 0) + (item.igst || 0))}
                  {item.taxPercent ? `\n(${item.taxPercent}%)` : ''}
                </Text>
              ) : null}
              <Text style={[s.itemsCell, s.cAmount]}>{formatCurrency(item.total)}</Text>
            </View>
          ))}
          {/* Items total row */}
          <View style={s.itemsTotalRow}>
            <Text style={[s.itemsTotalCell, s.cHash]} />
            <Text style={[s.itemsTotalCell, s.cItem]}>Total</Text>
            <Text style={[s.itemsTotalCell, s.cQty]}>{totalQty}</Text>
            <Text style={[s.itemsTotalCell, s.cUnit]} />
            <Text style={[s.itemsTotalCell, s.cPrice]} />
            {hasTax ? <Text style={[s.itemsTotalCell, s.cGst]}>{formatCurrency(invoice.totalGst)}</Text> : null}
            <Text style={[s.itemsTotalCell, s.cAmount]}>{formatCurrency(invoice.grandTotal)}</Text>
          </View>

          {/* ── Tax summary (only when there's tax) ── */}
          {hasTax ? (
            <View style={[s.taxBand, { borderTopWidth: 0.75, borderColor: borderHeavy }]}>
              {/* Empty left side keeps the strong horizontal break */}
              <View style={s.taxBoxLeft} />
              <View style={s.taxBox}>
                <View style={{ paddingHorizontal: 10, paddingTop: 8, paddingBottom: 4 }}>
                  <Text style={s.sectionLabel}>TAX SUMMARY</Text>
                </View>
                <View style={s.taxHeaderRow}>
                  <Text style={[s.taxHeaderCell, isIgst ? s.txHsnI : s.txHsn]}>HSN/SAC</Text>
                  <Text style={[s.taxHeaderCell, isIgst ? s.txTaxableI : s.txTaxable]}>TAXABLE</Text>
                  {isIgst ? (
                    <>
                      <Text style={[s.taxHeaderCell, s.txRateI]}>IGST %</Text>
                      <Text style={[s.taxHeaderCell, s.txAmtI]}>IGST AMT</Text>
                    </>
                  ) : (
                    <>
                      <Text style={[s.taxHeaderCell, s.txRate]}>CGST %</Text>
                      <Text style={[s.taxHeaderCell, s.txAmt]}>CGST AMT</Text>
                      <Text style={[s.taxHeaderCell, s.txRate]}>SGST %</Text>
                      <Text style={[s.taxHeaderCell, s.txAmt]}>SGST AMT</Text>
                    </>
                  )}
                  <Text style={[s.taxHeaderCell, isIgst ? s.txTotalI : s.txTotal]}>TOTAL TAX</Text>
                </View>
                {taxRows.map((row, i) => (
                  <View key={i} style={s.taxRow}>
                    <Text style={[s.taxCell, isIgst ? s.txHsnI : s.txHsn]}>{row.hsn}</Text>
                    <Text style={[s.taxCell, isIgst ? s.txTaxableI : s.txTaxable]}>{formatCurrency(row.taxableAmount)}</Text>
                    {isIgst ? (
                      <>
                        <Text style={[s.taxCell, s.txRateI]}>{row.igstRate}%</Text>
                        <Text style={[s.taxCell, s.txAmtI]}>{formatCurrency(row.igstAmt)}</Text>
                      </>
                    ) : (
                      <>
                        <Text style={[s.taxCell, s.txRate]}>{row.cgstRate}%</Text>
                        <Text style={[s.taxCell, s.txAmt]}>{formatCurrency(row.cgstAmt)}</Text>
                        <Text style={[s.taxCell, s.txRate]}>{row.sgstRate}%</Text>
                        <Text style={[s.taxCell, s.txAmt]}>{formatCurrency(row.sgstAmt)}</Text>
                      </>
                    )}
                    <Text style={[s.taxCell, isIgst ? s.txTotalI : s.txTotal]}>{formatCurrency(row.totalTax)}</Text>
                  </View>
                ))}
                <View style={s.taxTotalRow}>
                  <Text style={[s.taxTotalCell, isIgst ? s.txHsnI : s.txHsn]}>TOTAL</Text>
                  <Text style={[s.taxTotalCell, isIgst ? s.txTaxableI : s.txTaxable]}>
                    {formatCurrency(taxRows.reduce((sum, r) => sum + r.taxableAmount, 0))}
                  </Text>
                  {isIgst ? (
                    <>
                      <Text style={[s.taxTotalCell, s.txRateI]} />
                      <Text style={[s.taxTotalCell, s.txAmtI]}>
                        {formatCurrency(taxRows.reduce((sum, r) => sum + r.igstAmt, 0))}
                      </Text>
                    </>
                  ) : (
                    <>
                      <Text style={[s.taxTotalCell, s.txRate]} />
                      <Text style={[s.taxTotalCell, s.txAmt]}>
                        {formatCurrency(taxRows.reduce((sum, r) => sum + r.cgstAmt, 0))}
                      </Text>
                      <Text style={[s.taxTotalCell, s.txRate]} />
                      <Text style={[s.taxTotalCell, s.txAmt]}>
                        {formatCurrency(taxRows.reduce((sum, r) => sum + r.sgstAmt, 0))}
                      </Text>
                    </>
                  )}
                  <Text style={[s.taxTotalCell, isIgst ? s.txTotalI : s.txTotal]}>{formatCurrency(invoice.totalGst)}</Text>
                </View>
              </View>
            </View>
          ) : null}

          {/* ── Words / Payment mode (left)  +  Amounts box (right) ── */}
          <View style={{ flexDirection: 'row', borderBottomWidth: 0.75, borderColor: borderHeavy }}>
            <View style={[s.wordsBox, { width: '60%', borderRightWidth: 0.5, borderColor: borderHeavy }]}>
              <Text style={s.sectionLabel}>INVOICE AMOUNT IN WORDS</Text>
              <Text style={s.wordsValue}>{numberToWords(invoice.grandTotal)}</Text>
              {invoice.paymentMode ? (
                <View style={{ marginTop: 10 }}>
                  <Text style={s.sectionLabel}>PAYMENT MODE</Text>
                  <Text style={s.paymentModeText}>{invoice.paymentMode}</Text>
                </View>
              ) : null}
            </View>

            <View style={[s.amountsBox, { width: '40%' }]}>
              <View style={s.amtRow}>
                <Text style={s.amtLabel}>Sub Total</Text>
                <Text style={s.amtValue}>Rs {formatCurrency(invoice.subtotal)}</Text>
              </View>
              {invoice.discountTotal ? (
                <View style={s.amtRow}>
                  <Text style={s.amtLabel}>Discount</Text>
                  <Text style={s.amtValue}>- Rs {formatCurrency(invoice.discountTotal)}</Text>
                </View>
              ) : null}
              {invoice.totalGst ? (
                <View style={s.amtRow}>
                  <Text style={s.amtLabel}>{isIgst ? 'IGST' : 'CGST + SGST'}</Text>
                  <Text style={s.amtValue}>Rs {formatCurrency(invoice.totalGst)}</Text>
                </View>
              ) : null}
              {invoice.roundOff ? (
                <View style={s.amtRow}>
                  <Text style={s.amtLabel}>Round Off</Text>
                  <Text style={s.amtValue}>Rs {formatCurrency(invoice.roundOff)}</Text>
                </View>
              ) : null}
              <View style={s.amtTotalRow}>
                <Text style={s.amtTotalLabel}>Total</Text>
                <Text style={s.amtTotalValue}>Rs {formatCurrency(invoice.grandTotal)}</Text>
              </View>
              <View style={s.amtRow}>
                <Text style={s.amtLabel}>Received</Text>
                <Text style={s.amtValue}>Rs {formatCurrency(totalPaid)}</Text>
              </View>
              <View style={s.amtRowLast}>
                <Text style={s.amtLabel}>Balance</Text>
                <Text style={s.amtValue}>Rs {formatCurrency(balance)}</Text>
              </View>
            </View>
          </View>

          {/* ── Footer trio: Bank+QR | Terms | Signature ── */}
          <View style={s.footerBand}>
            {/* Bank + QR */}
            {(hasBank || hasQr) ? (
              <View style={[s.footerCol, s.footerColDivider, { width: '36%' }]}>
                <Text style={s.sectionLabel}>BANK DETAILS</Text>
                <View style={s.bankRow}>
                  {hasQr ? <Image src={invoice.upiQrUrl} style={s.qrImage} /> : null}
                  <View style={{ flex: 1 }}>
                    {invoice.bankName ? (
                      <View style={s.bankField}>
                        <Text style={s.bankLabel}>Name</Text>
                        <Text style={s.bankValue}>{invoice.bankName}{invoice.bankBranch ? `, ${invoice.bankBranch}` : ''}</Text>
                      </View>
                    ) : null}
                    {invoice.bankAccountNo ? (
                      <View style={s.bankField}>
                        <Text style={s.bankLabel}>A/c No.</Text>
                        <Text style={s.bankValue}>{invoice.bankAccountNo}</Text>
                      </View>
                    ) : null}
                    {invoice.bankIfsc ? (
                      <View style={s.bankField}>
                        <Text style={s.bankLabel}>IFSC</Text>
                        <Text style={s.bankValue}>{invoice.bankIfsc}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </View>
            ) : null}

            {/* Terms */}
            {invoice.termsAndConditions ? (
              <View style={[s.footerCol, s.footerColDivider, { width: (hasBank || hasQr) ? '36%' : '70%' }]}>
                <Text style={s.sectionLabel}>TERMS &amp; CONDITIONS</Text>
                <Text style={s.termsBody}>{invoice.termsAndConditions}</Text>
              </View>
            ) : null}

            {/* Signature */}
            <View style={[s.footerCol, { flex: 1 }]}>
              <Text style={s.signatureFor}>For {invoice.companyName || 'Company'}</Text>
              {invoice.signatureUrl ? (
                <Image src={invoice.signatureUrl} style={s.signatureImage} />
              ) : (
                <View style={s.signaturePlaceholder} />
              )}
              <Text style={s.signatureLabel}>Authorized Signatory</Text>
            </View>
          </View>
        </View>

        {/* Notes — sit outside the frame, under it, only if present */}
        {invoice.notes ? (
          <View style={{ marginTop: 8 }}>
            <Text style={s.sectionLabel}>NOTES</Text>
            <Text style={s.termsBody}>{invoice.notes}</Text>
          </View>
        ) : null}
      </Page>
    </Document>
  )
}
