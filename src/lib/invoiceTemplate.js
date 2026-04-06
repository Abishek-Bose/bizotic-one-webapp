import React from 'react'
import { Document, Page, Text, View, Image, StyleSheet } from '@react-pdf/renderer'

const s = StyleSheet.create({
  page: { padding: 30, fontSize: 9, fontFamily: 'Helvetica', color: '#1a1a1a' },
  // Header
  headerTitle: { fontSize: 16, fontFamily: 'Helvetica-Bold', textAlign: 'center', marginBottom: 12, color: '#222' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  headerLeft: { flex: 1 },
  headerRight: { alignItems: 'flex-end' },
  companyName: { fontSize: 13, fontFamily: 'Helvetica-Bold', marginBottom: 2 },
  companyDetail: { fontSize: 8, color: '#444', lineHeight: 1.4 },
  gstinLabel: { fontSize: 9, fontFamily: 'Helvetica-Bold', color: '#333' },
  logo: { width: 60, height: 60, objectFit: 'contain', marginBottom: 4 },
  // Divider
  divider: { borderBottomWidth: 1, borderColor: '#ccc', marginVertical: 8 },
  dividerBold: { borderBottomWidth: 2, borderColor: '#333', marginVertical: 8 },
  // Bill To & Invoice Details
  twoCol: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  col: { flex: 1 },
  colRight: { flex: 1, alignItems: 'flex-end' },
  sectionLabel: { fontSize: 9, fontFamily: 'Helvetica-Bold', color: '#555', marginBottom: 4 },
  text: { fontSize: 9, color: '#333', lineHeight: 1.5 },
  textBold: { fontSize: 9, fontFamily: 'Helvetica-Bold', color: '#222' },
  textSmall: { fontSize: 8, color: '#555', lineHeight: 1.4 },
  // Table
  table: { marginTop: 6, marginBottom: 6 },
  tableHeader: { flexDirection: 'row', backgroundColor: '#e8e8e8', paddingVertical: 6, paddingHorizontal: 4, borderBottomWidth: 1, borderColor: '#bbb' },
  tableHeaderText: { fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#333' },
  tableRow: { flexDirection: 'row', paddingVertical: 5, paddingHorizontal: 4, borderBottomWidth: 0.5, borderColor: '#ddd' },
  tableCell: { fontSize: 8.5, color: '#333' },
  tableCellBold: { fontSize: 8.5, fontFamily: 'Helvetica-Bold', color: '#222' },
  // Column widths
  colHash: { width: '4%' },
  colItem: { width: '28%' },
  colHsn: { width: '10%' },
  colQty: { width: '8%', textAlign: 'center' },
  colUnit: { width: '8%', textAlign: 'center' },
  colPrice: { width: '15%', textAlign: 'right' },
  colGst: { width: '12%', textAlign: 'right' },
  colAmount: { width: '15%', textAlign: 'right' },
  // Tax summary table
  taxTable: { marginTop: 6 },
  taxHeader: { flexDirection: 'row', backgroundColor: '#f0f0f0', paddingVertical: 4, paddingHorizontal: 4, borderBottomWidth: 0.5, borderColor: '#ccc' },
  taxHeaderText: { fontSize: 7, fontFamily: 'Helvetica-Bold', color: '#444' },
  taxRow: { flexDirection: 'row', paddingVertical: 3, paddingHorizontal: 4, borderBottomWidth: 0.5, borderColor: '#eee' },
  taxCell: { fontSize: 7.5, color: '#333' },
  taxCellBold: { fontSize: 7.5, fontFamily: 'Helvetica-Bold', color: '#222' },
  taxColHsn: { width: '15%' },
  taxColTaxable: { width: '17%', textAlign: 'right' },
  taxColRate: { width: '8%', textAlign: 'center' },
  taxColAmt: { width: '14%', textAlign: 'right' },
  taxColTotal: { width: '16%', textAlign: 'right' },
  // Totals
  totalsBlock: { alignItems: 'flex-end' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', width: 220, paddingVertical: 3 },
  totalLabel: { fontSize: 9, color: '#555' },
  totalValue: { fontSize: 9, fontFamily: 'Helvetica-Bold', textAlign: 'right' },
  grandRow: { flexDirection: 'row', justifyContent: 'space-between', width: 220, paddingVertical: 5, borderTopWidth: 2, borderColor: '#333', marginTop: 2 },
  grandLabel: { fontSize: 10, fontFamily: 'Helvetica-Bold' },
  grandValue: { fontSize: 10, fontFamily: 'Helvetica-Bold' },
  // Bottom section
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  bottomLeft: { flex: 1, paddingRight: 20 },
  bottomRight: { width: 180, alignItems: 'center' },
  bankTitle: { fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#444', marginBottom: 3 },
  bankText: { fontSize: 8, color: '#444', lineHeight: 1.5 },
  termsTitle: { fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#444', marginBottom: 3 },
  termsText: { fontSize: 7.5, color: '#555', lineHeight: 1.5 },
  signatureImage: { width: 100, height: 40, objectFit: 'contain', marginBottom: 4 },
  signatureLine: { width: 140, borderBottomWidth: 1, borderColor: '#999', marginBottom: 3 },
  signatureLabel: { fontSize: 8, color: '#666' },
  qrImage: { width: 70, height: 70, objectFit: 'contain', marginTop: 6 },
  // Amount in words
  wordsRow: { marginTop: 4, marginBottom: 2 },
  wordsLabel: { fontSize: 8, color: '#555' },
  wordsValue: { fontSize: 8.5, fontFamily: 'Helvetica-Bold', color: '#222' },
  // Footer
  footer: { position: 'absolute', bottom: 20, left: 30, right: 30, borderTopWidth: 0.5, borderColor: '#ddd', paddingTop: 6 },
  footerText: { fontSize: 7, color: '#999', textAlign: 'center' },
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

  // Build tax summary grouped by HSN
  const taxSummary = {}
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
      taxSummary[hsn].totalTax += (item.cgst || 0) + (item.sgst || 0) + (item.igst || 0)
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

  return (
    <Document>
      <Page size="A4" style={s.page}>
        {/* Title */}
        <Text style={s.headerTitle}>{title}</Text>

        <View style={s.divider} />

        {/* Company Info + GSTIN */}
        <View style={s.headerRow}>
          <View style={[s.headerLeft, { flexDirection: 'row', gap: 10 }]}>
            {invoice.logoUrl && (
              <Image src={invoice.logoUrl} style={s.logo} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={s.companyName}>{invoice.companyName || 'Company Name'}</Text>
              {invoice.companyAddress ? <Text style={s.companyDetail}>{invoice.companyAddress}</Text> : null}
              {invoice.companyEmail ? <Text style={s.companyDetail}>Email: {invoice.companyEmail}</Text> : null}
              {invoice.companyPhone ? <Text style={s.companyDetail}>Phone: {invoice.companyPhone}</Text> : null}
              {invoice.companyState ? <Text style={s.companyDetail}>State: {invoice.companyState}</Text> : null}
            </View>
          </View>
          <View style={s.headerRight}>
            {invoice.companyGstin ? <Text style={s.gstinLabel}>GSTIN: {invoice.companyGstin}</Text> : null}
            {invoice.companyPan ? <Text style={[s.companyDetail, { marginTop: 2 }]}>PAN: {invoice.companyPan}</Text> : null}
          </View>
        </View>

        <View style={s.divider} />

        {/* Bill To + Invoice Details */}
        <View style={s.twoCol}>
          <View style={s.col}>
            <Text style={s.sectionLabel}>Bill To:</Text>
            <Text style={s.textBold}>{invoice.client?.clientName || ''}</Text>
            {invoice.client?.billingAddress ? <Text style={s.textSmall}>{invoice.client.billingAddress}</Text> : null}
            {invoice.client?.gstin ? <Text style={s.textSmall}>GSTIN: {invoice.client.gstin}</Text> : null}
            {invoice.client?.phone ? <Text style={s.textSmall}>Phone: {invoice.client.phone}</Text> : null}
            {invoice.client?.email ? <Text style={s.textSmall}>Email: {invoice.client.email}</Text> : null}
            {invoice.client?.state ? <Text style={s.textSmall}>State: {invoice.client.state}</Text> : null}
          </View>
          <View style={s.colRight}>
            <Text style={s.sectionLabel}>Invoice Details:</Text>
            <Text style={s.text}>No: {invoice.invoiceNumber}</Text>
            <Text style={s.text}>Date: {new Date(invoice.invoiceDate).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })}</Text>
            {invoice.stateOfSupply ? <Text style={s.text}>Place Of Supply: {invoice.stateOfSupply}</Text> : null}
            {invoice.dueDate ? <Text style={s.text}>Due Date: {new Date(invoice.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })}</Text> : null}
          </View>
        </View>

        {/* Line Items Table */}
        <View style={s.table}>
          <View style={s.tableHeader}>
            <Text style={[s.tableHeaderText, s.colHash]}>#</Text>
            <Text style={[s.tableHeaderText, s.colItem]}>Item name</Text>
            <Text style={[s.tableHeaderText, s.colHsn]}>HSN/SAC</Text>
            <Text style={[s.tableHeaderText, s.colQty]}>Quantity</Text>
            <Text style={[s.tableHeaderText, s.colUnit]}>Unit</Text>
            <Text style={[s.tableHeaderText, s.colPrice]}>Price/Unit</Text>
            <Text style={[s.tableHeaderText, s.colGst]}>GST</Text>
            <Text style={[s.tableHeaderText, s.colAmount]}>Amount</Text>
          </View>
          {invoice.items?.map((item, idx) => (
            <View key={item.id || idx} style={s.tableRow}>
              <Text style={[s.tableCell, s.colHash]}>{idx + 1}</Text>
              <Text style={[s.tableCell, s.colItem]}>{item.description}</Text>
              <Text style={[s.tableCell, s.colHsn]}>{item.hsnCode || '-'}</Text>
              <Text style={[s.tableCell, s.colQty]}>{item.qty}</Text>
              <Text style={[s.tableCell, s.colUnit]}>{item.unit || 'Nos'}</Text>
              <Text style={[s.tableCell, s.colPrice]}>{formatCurrency(item.rate)}</Text>
              <Text style={[s.tableCell, s.colGst]}>{formatCurrency((item.cgst || 0) + (item.sgst || 0) + (item.igst || 0))}{item.taxPercent ? `\n(${item.taxPercent}%)` : ''}</Text>
              <Text style={[s.tableCell, s.colAmount]}>{formatCurrency(item.total)}</Text>
            </View>
          ))}
          {/* Total row */}
          <View style={[s.tableRow, { backgroundColor: '#f5f5f5', borderTopWidth: 1, borderColor: '#ccc' }]}>
            <Text style={[s.tableCellBold, s.colHash]} />
            <Text style={[s.tableCellBold, s.colItem]}>Total</Text>
            <Text style={[s.tableCellBold, s.colHsn]} />
            <Text style={[s.tableCellBold, s.colQty]}>{invoice.items?.reduce((sum, i) => sum + (i.qty || 0), 0)}</Text>
            <Text style={[s.tableCellBold, s.colUnit]} />
            <Text style={[s.tableCellBold, s.colPrice]} />
            <Text style={[s.tableCellBold, s.colGst]}>{formatCurrency(invoice.totalGst)}</Text>
            <Text style={[s.tableCellBold, s.colAmount]}>{formatCurrency(invoice.grandTotal)}</Text>
          </View>
        </View>

        {/* Tax Summary + Totals side by side */}
        <View style={s.twoCol}>
          {/* Tax Summary */}
          <View style={[s.col, { paddingRight: 10 }]}>
            <Text style={[s.sectionLabel, { marginBottom: 4 }]}>Tax Summary:</Text>
            <View style={s.taxTable}>
              <View style={s.taxHeader}>
                <Text style={[s.taxHeaderText, s.taxColHsn]}>HSN/SAC</Text>
                <Text style={[s.taxHeaderText, s.taxColTaxable]}>Taxable Amt</Text>
                {isIgst ? (
                  <>
                    <Text style={[s.taxHeaderText, s.taxColRate]}>IGST %</Text>
                    <Text style={[s.taxHeaderText, s.taxColAmt]}>IGST Amt</Text>
                  </>
                ) : (
                  <>
                    <Text style={[s.taxHeaderText, s.taxColRate]}>CGST %</Text>
                    <Text style={[s.taxHeaderText, s.taxColAmt]}>CGST Amt</Text>
                    <Text style={[s.taxHeaderText, s.taxColRate]}>SGST %</Text>
                    <Text style={[s.taxHeaderText, s.taxColAmt]}>SGST Amt</Text>
                  </>
                )}
                <Text style={[s.taxHeaderText, s.taxColTotal]}>Total Tax</Text>
              </View>
              {taxRows.map((row, i) => (
                <View key={i} style={s.taxRow}>
                  <Text style={[s.taxCell, s.taxColHsn]}>{row.hsn}</Text>
                  <Text style={[s.taxCell, s.taxColTaxable]}>{formatCurrency(row.taxableAmount)}</Text>
                  {isIgst ? (
                    <>
                      <Text style={[s.taxCell, s.taxColRate]}>{row.igstRate}%</Text>
                      <Text style={[s.taxCell, s.taxColAmt]}>{formatCurrency(row.igstAmt)}</Text>
                    </>
                  ) : (
                    <>
                      <Text style={[s.taxCell, s.taxColRate]}>{row.cgstRate}%</Text>
                      <Text style={[s.taxCell, s.taxColAmt]}>{formatCurrency(row.cgstAmt)}</Text>
                      <Text style={[s.taxCell, s.taxColRate]}>{row.sgstRate}%</Text>
                      <Text style={[s.taxCell, s.taxColAmt]}>{formatCurrency(row.sgstAmt)}</Text>
                    </>
                  )}
                  <Text style={[s.taxCellBold, s.taxColTotal]}>{formatCurrency(row.totalTax)}</Text>
                </View>
              ))}
              {/* Tax total row */}
              <View style={[s.taxRow, { borderTopWidth: 1, borderColor: '#ccc' }]}>
                <Text style={[s.taxCellBold, s.taxColHsn]}>TOTAL</Text>
                <Text style={[s.taxCellBold, s.taxColTaxable]}>{formatCurrency(taxRows.reduce((sum, r) => sum + r.taxableAmount, 0))}</Text>
                {isIgst ? (
                  <>
                    <Text style={[s.taxCellBold, s.taxColRate]} />
                    <Text style={[s.taxCellBold, s.taxColAmt]}>{formatCurrency(taxRows.reduce((sum, r) => sum + r.igstAmt, 0))}</Text>
                  </>
                ) : (
                  <>
                    <Text style={[s.taxCellBold, s.taxColRate]} />
                    <Text style={[s.taxCellBold, s.taxColAmt]}>{formatCurrency(taxRows.reduce((sum, r) => sum + r.cgstAmt, 0))}</Text>
                    <Text style={[s.taxCellBold, s.taxColRate]} />
                    <Text style={[s.taxCellBold, s.taxColAmt]}>{formatCurrency(taxRows.reduce((sum, r) => sum + r.sgstAmt, 0))}</Text>
                  </>
                )}
                <Text style={[s.taxCellBold, s.taxColTotal]}>{formatCurrency(invoice.totalGst)}</Text>
              </View>
            </View>
          </View>

          {/* Totals */}
          <View style={[s.colRight, { paddingLeft: 10 }]}>
            <View style={s.totalsBlock}>
              <View style={s.totalRow}>
                <Text style={s.totalLabel}>Sub Total :</Text>
                <Text style={s.totalValue}>{formatCurrency(invoice.subtotal)}</Text>
              </View>
              {invoice.roundOff !== 0 && (
                <View style={s.totalRow}>
                  <Text style={s.totalLabel}>Round Off :</Text>
                  <Text style={s.totalValue}>{formatCurrency(invoice.roundOff)}</Text>
                </View>
              )}
              <View style={s.grandRow}>
                <Text style={s.grandLabel}>Total :</Text>
                <Text style={s.grandValue}>{formatCurrency(invoice.grandTotal)}</Text>
              </View>

              {/* Amount in Words */}
              <View style={s.wordsRow}>
                <Text style={s.wordsLabel}>Invoice Amount in Words:</Text>
                <Text style={s.wordsValue}>{numberToWords(invoice.grandTotal)}</Text>
              </View>

              {/* Received & Balance */}
              <View style={s.totalRow}>
                <Text style={s.totalLabel}>Received :</Text>
                <Text style={s.totalValue}>{formatCurrency(totalPaid)}</Text>
              </View>
              <View style={s.totalRow}>
                <Text style={s.totalLabel}>Balance :</Text>
                <Text style={s.totalValue}>{formatCurrency(balance)}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={s.divider} />

        {/* Bottom: Terms, Bank, Signature, QR */}
        <View style={s.bottomRow}>
          <View style={s.bottomLeft}>
            {/* Terms */}
            {invoice.termsAndConditions ? (
              <View style={{ marginBottom: 8 }}>
                <Text style={s.termsTitle}>Terms & Conditions:</Text>
                <Text style={s.termsText}>{invoice.termsAndConditions}</Text>
              </View>
            ) : null}

            {/* Bank Details */}
            {(invoice.bankName || invoice.bankAccountNo || invoice.bankIfsc) ? (
              <View>
                <Text style={s.bankTitle}>Bank Details:</Text>
                {invoice.bankName ? <Text style={s.bankText}>Name : {invoice.bankName}{invoice.bankBranch ? `, ${invoice.bankBranch}` : ''}</Text> : null}
                {invoice.bankAccountNo ? <Text style={s.bankText}>Account No. : {invoice.bankAccountNo}</Text> : null}
                {invoice.bankIfsc ? <Text style={s.bankText}>IFSC code : {invoice.bankIfsc}</Text> : null}
              </View>
            ) : null}

            {/* UPI QR */}
            {invoice.upiQrUrl ? (
              <View style={{ marginTop: 8 }}>
                <Text style={s.bankTitle}>Scan to Pay:</Text>
                <Image src={invoice.upiQrUrl} style={s.qrImage} />
              </View>
            ) : null}
          </View>

          {/* Signature */}
          <View style={s.bottomRight}>
            <Text style={[s.textBold, { fontSize: 8, marginBottom: 10 }]}>For {invoice.companyName || 'Company'}:</Text>
            {invoice.signatureUrl ? (
              <Image src={invoice.signatureUrl} style={s.signatureImage} />
            ) : (
              <View style={{ height: 40 }} />
            )}
            <View style={s.signatureLine} />
            <Text style={s.signatureLabel}>Authorized Signatory</Text>
          </View>
        </View>

        {/* Notes */}
        {invoice.notes ? (
          <View style={{ marginTop: 10 }}>
            <Text style={s.termsTitle}>Notes:</Text>
            <Text style={s.termsText}>{invoice.notes}</Text>
          </View>
        ) : null}

        {/* Footer */}
        <View style={s.footer}>
          <Text style={s.footerText}>Generated by Bizotic CRM | {new Date().toLocaleDateString('en-IN')}</Text>
        </View>
      </Page>
    </Document>
  )
}
