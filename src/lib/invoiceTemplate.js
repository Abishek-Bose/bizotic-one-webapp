import React from 'react'
import { Document, Page, Text, View, Image, StyleSheet } from '@react-pdf/renderer'

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: 'Helvetica', color: '#1a1a1a' },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, alignItems: 'flex-start' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  logo: { width: 60, height: 60, objectFit: 'contain' },
  brand: { fontSize: 20, fontWeight: 'bold', fontFamily: 'Helvetica-Bold' },
  brandSub: { fontSize: 8, color: '#666', marginTop: 2 },
  docTitle: { fontSize: 14, fontFamily: 'Helvetica-Bold', textAlign: 'right' },
  docNumber: { fontSize: 10, color: '#666', textAlign: 'right', marginTop: 2 },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 8, color: '#888', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6, fontFamily: 'Helvetica-Bold' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { color: '#666', fontSize: 9 },
  value: { fontSize: 10 },
  tableHeader: { flexDirection: 'row', backgroundColor: '#f4f4f5', padding: 8, borderBottomWidth: 1, borderColor: '#e4e4e7' },
  tableHeaderText: { fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#666', textTransform: 'uppercase' },
  tableRow: { flexDirection: 'row', padding: 8, borderBottomWidth: 1, borderColor: '#f4f4f5' },
  tableCell: { fontSize: 9 },
  colNum: { width: '5%' },
  colItem: { width: '30%' },
  colHsn: { width: '12%' },
  colQty: { width: '8%', textAlign: 'right' },
  colUnit: { width: '8%' },
  colRate: { width: '12%', textAlign: 'right' },
  colTax: { width: '10%', textAlign: 'right' },
  colTotal: { width: '15%', textAlign: 'right' },
  totalsSection: { alignItems: 'flex-end', marginTop: 15 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', width: 200, paddingVertical: 3 },
  totalLabel: { fontSize: 9, color: '#666' },
  totalValue: { fontSize: 9, fontFamily: 'Helvetica-Bold' },
  grandTotalRow: { flexDirection: 'row', justifyContent: 'space-between', width: 200, paddingVertical: 6, borderTopWidth: 2, borderColor: '#1a1a1a', marginTop: 4 },
  grandTotalLabel: { fontSize: 11, fontFamily: 'Helvetica-Bold' },
  grandTotalValue: { fontSize: 11, fontFamily: 'Helvetica-Bold' },
  signatureSection: { marginTop: 40, flexDirection: 'row', justifyContent: 'flex-end' },
  signatureBlock: { alignItems: 'center', width: 180 },
  signatureImage: { width: 120, height: 50, objectFit: 'contain', marginBottom: 4 },
  signatureLine: { width: 150, borderBottomWidth: 1, borderColor: '#ccc', marginBottom: 4 },
  signatureLabel: { fontSize: 8, color: '#888' },
  footer: { position: 'absolute', bottom: 40, left: 40, right: 40, borderTopWidth: 1, borderColor: '#e4e4e7', paddingTop: 10 },
  footerText: { fontSize: 8, color: '#888', textAlign: 'center' },
})

const DOC_TITLES = {
  SALE_INVOICE: 'Tax Invoice',
  ESTIMATE: 'Estimate / Quotation',
  PROFORMA: 'Proforma Invoice',
  CREDIT_NOTE: 'Credit Note',
  DELIVERY_CHALLAN: 'Delivery Challan',
  SALE_ORDER: 'Sale Order',
}

export default function InvoiceTemplate({ invoice, totalPaid = 0, balance = 0 }) {
  const title = DOC_TITLES[invoice.documentType] || 'Invoice'

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {invoice.logoUrl && (
              <Image src={invoice.logoUrl} style={styles.logo} />
            )}
            <View>
              <Text style={styles.brand}>BIZOTIC</Text>
              <Text style={styles.brandSub}>Business Management Platform</Text>
            </View>
          </View>
          <View>
            <Text style={styles.docTitle}>{title}</Text>
            <Text style={styles.docNumber}>{invoice.invoiceNumber}</Text>
            <Text style={styles.docNumber}>Date: {new Date(invoice.invoiceDate).toLocaleDateString('en-IN')}</Text>
            {invoice.dueDate && <Text style={styles.docNumber}>Due: {new Date(invoice.dueDate).toLocaleDateString('en-IN')}</Text>}
          </View>
        </View>

        {/* Bill To */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Bill To</Text>
          <Text style={styles.value}>{invoice.client?.clientName}</Text>
          {invoice.client?.gstin && <Text style={styles.label}>GSTIN: {invoice.client.gstin}</Text>}
          {invoice.client?.billingAddress && <Text style={styles.label}>{invoice.client.billingAddress}</Text>}
          {invoice.client?.phone && <Text style={styles.label}>Phone: {invoice.client.phone}</Text>}
        </View>

        {/* Line Items Table */}
        <View style={styles.section}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, styles.colNum]}>#</Text>
            <Text style={[styles.tableHeaderText, styles.colItem]}>Item</Text>
            <Text style={[styles.tableHeaderText, styles.colHsn]}>HSN</Text>
            <Text style={[styles.tableHeaderText, styles.colQty]}>Qty</Text>
            <Text style={[styles.tableHeaderText, styles.colUnit]}>Unit</Text>
            <Text style={[styles.tableHeaderText, styles.colRate]}>Rate</Text>
            <Text style={[styles.tableHeaderText, styles.colTax]}>Tax %</Text>
            <Text style={[styles.tableHeaderText, styles.colTotal]}>Total</Text>
          </View>
          {invoice.items?.map((item, idx) => (
            <View key={item.id || idx} style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.colNum]}>{idx + 1}</Text>
              <Text style={[styles.tableCell, styles.colItem]}>{item.description}</Text>
              <Text style={[styles.tableCell, styles.colHsn]}>{item.hsnCode || '-'}</Text>
              <Text style={[styles.tableCell, styles.colQty]}>{item.qty}</Text>
              <Text style={[styles.tableCell, styles.colUnit]}>{item.unit || '-'}</Text>
              <Text style={[styles.tableCell, styles.colRate]}>Rs.{item.rate?.toFixed(2)}</Text>
              <Text style={[styles.tableCell, styles.colTax]}>{item.taxPercent}%</Text>
              <Text style={[styles.tableCell, styles.colTotal]}>Rs.{item.total?.toFixed(2)}</Text>
            </View>
          ))}
        </View>

        {/* Totals */}
        <View style={styles.totalsSection}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal</Text>
            <Text style={styles.totalValue}>Rs.{invoice.subtotal?.toFixed(2)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>GST</Text>
            <Text style={styles.totalValue}>Rs.{invoice.totalGst?.toFixed(2)}</Text>
          </View>
          {invoice.roundOff !== 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Round Off</Text>
              <Text style={styles.totalValue}>Rs.{invoice.roundOff?.toFixed(2)}</Text>
            </View>
          )}
          <View style={styles.grandTotalRow}>
            <Text style={styles.grandTotalLabel}>Grand Total</Text>
            <Text style={styles.grandTotalValue}>Rs.{invoice.grandTotal?.toFixed(2)}</Text>
          </View>
          {totalPaid > 0 && (
            <>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Paid</Text>
                <Text style={styles.totalValue}>Rs.{totalPaid.toFixed(2)}</Text>
              </View>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Balance</Text>
                <Text style={styles.totalValue}>Rs.{balance.toFixed(2)}</Text>
              </View>
            </>
          )}
        </View>

        {/* Notes */}
        {invoice.notes && (
          <View style={[styles.section, { marginTop: 20 }]}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <Text style={styles.label}>{invoice.notes}</Text>
          </View>
        )}

        {/* Signature */}
        <View style={styles.signatureSection}>
          <View style={styles.signatureBlock}>
            {invoice.signatureUrl ? (
              <Image src={invoice.signatureUrl} style={styles.signatureImage} />
            ) : (
              <View style={{ height: 50 }} />
            )}
            <View style={styles.signatureLine} />
            <Text style={styles.signatureLabel}>Authorized Signatory</Text>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Generated by Bizotic CRM | {new Date().toLocaleDateString('en-IN')}</Text>
        </View>
      </Page>
    </Document>
  )
}
