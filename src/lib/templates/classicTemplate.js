import React from 'react'
import { Document, Page, Text, View, Image, StyleSheet } from '@react-pdf/renderer'
import { t, docTypeLabel } from '../invoiceLabels'

/**
 * Classic theme — black-bordered, traditional Indian tax-invoice layout.
 * Heavy borders, serif-feeling type via Times-Roman, no colour accents.
 */
const s = StyleSheet.create({
  page: { padding: 24, fontSize: 9, fontFamily: 'Times-Roman', color: '#000' },
  outer: { borderWidth: 1.5, borderColor: '#000', padding: 8 },
  centerTitle: { fontSize: 14, fontFamily: 'Times-Bold', textAlign: 'center', textTransform: 'uppercase', marginBottom: 4 },
  subtitle: { fontSize: 9, textAlign: 'center', marginBottom: 6 },
  hr: { borderBottomWidth: 1, borderColor: '#000', marginVertical: 4 },
  row: { flexDirection: 'row' },
  col: { flex: 1, padding: 4 },
  colBorder: { flex: 1, padding: 4, borderRightWidth: 1, borderColor: '#000' },
  label: { fontSize: 8, fontFamily: 'Times-Bold', marginBottom: 2 },
  text: { fontSize: 9, lineHeight: 1.5 },
  bold: { fontFamily: 'Times-Bold' },
  table: { borderWidth: 1, borderColor: '#000', marginTop: 6 },
  thead: { flexDirection: 'row', backgroundColor: '#eee', borderBottomWidth: 1, borderColor: '#000' },
  th: { padding: 4, fontFamily: 'Times-Bold', fontSize: 8, borderRightWidth: 0.5, borderColor: '#000' },
  tr: { flexDirection: 'row', borderBottomWidth: 0.5, borderColor: '#000' },
  td: { padding: 4, fontSize: 8.5, borderRightWidth: 0.5, borderColor: '#000' },
  cHash: { width: '5%', textAlign: 'center' },
  cItem: { width: '34%' },
  cHsn:  { width: '12%', textAlign: 'center' },
  cQty:  { width: '9%', textAlign: 'center' },
  cRate: { width: '13%', textAlign: 'right' },
  cTax:  { width: '13%', textAlign: 'right' },
  cAmt:  { width: '14%', textAlign: 'right' },
  totalsBox: { marginTop: 6, borderWidth: 1, borderColor: '#000', padding: 6, alignSelf: 'flex-end', width: 240 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 1 },
  grandRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4, paddingTop: 4, borderTopWidth: 1, borderColor: '#000' },
  footer: { marginTop: 12, padding: 6, borderTopWidth: 1, borderColor: '#000' },
})

const fmt = (n) => Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function ClassicTemplate({ invoice, totalPaid = 0, balance = 0 }) {
  const lang = invoice.language || 'en'
  const items = invoice.items || []
  const totalCgst = items.reduce((s, i) => s + (i.cgst || 0), 0)
  const totalSgst = items.reduce((s, i) => s + (i.sgst || 0), 0)
  const totalIgst = items.reduce((s, i) => s + (i.igst || 0), 0)

  return (
    <Document>
      <Page size="A4" style={s.page}>
        <View style={s.outer}>
          <Text style={s.centerTitle}>{docTypeLabel(invoice.documentType, lang)}</Text>
          <Text style={s.subtitle}>(ORIGINAL FOR RECIPIENT)</Text>
          <View style={s.hr} />

          {/* Company + Invoice meta */}
          <View style={s.row}>
            <View style={s.colBorder}>
              <Text style={[s.text, s.bold]}>{invoice.companyName || ''}</Text>
              {invoice.companyAddress && <Text style={s.text}>{invoice.companyAddress}</Text>}
              {invoice.companyGstin && <Text style={s.text}>GSTIN: {invoice.companyGstin}</Text>}
              {invoice.companyPhone && <Text style={s.text}>{invoice.companyPhone}</Text>}
            </View>
            <View style={s.col}>
              <Text style={s.text}><Text style={s.bold}>{t('invoiceNo', lang)}: </Text>{invoice.invoiceNumber}</Text>
              <Text style={s.text}><Text style={s.bold}>{t('date', lang)}: </Text>{new Date(invoice.invoiceDate).toLocaleDateString('en-IN')}</Text>
              {invoice.dueDate && <Text style={s.text}><Text style={s.bold}>{t('dueDate', lang)}: </Text>{new Date(invoice.dueDate).toLocaleDateString('en-IN')}</Text>}
              {invoice.stateOfSupply && <Text style={s.text}><Text style={s.bold}>State of Supply: </Text>{invoice.stateOfSupply}</Text>}
            </View>
          </View>

          <View style={s.hr} />

          {/* Bill To */}
          <View style={s.row}>
            <View style={s.col}>
              <Text style={s.label}>{t('billTo', lang)}</Text>
              <Text style={[s.text, s.bold]}>{invoice.client?.clientName || ''}</Text>
              {invoice.client?.billingAddress && <Text style={s.text}>{invoice.client.billingAddress}</Text>}
              {invoice.client?.gstin && <Text style={s.text}>GSTIN: {invoice.client.gstin}</Text>}
              {invoice.client?.phone && <Text style={s.text}>{invoice.client.phone}</Text>}
            </View>
          </View>

          {/* Items table */}
          <View style={s.table}>
            <View style={s.thead}>
              <Text style={[s.th, s.cHash]}>#</Text>
              <Text style={[s.th, s.cItem]}>{t('item', lang)}</Text>
              <Text style={[s.th, s.cHsn]}>{t('hsn', lang)}</Text>
              <Text style={[s.th, s.cQty]}>{t('qty', lang)}</Text>
              <Text style={[s.th, s.cRate]}>{t('rate', lang)}</Text>
              <Text style={[s.th, s.cTax]}>{t('tax', lang)}</Text>
              <Text style={[s.th, s.cAmt]}>{t('amount', lang)}</Text>
            </View>
            {items.map((it, i) => (
              <View key={i} style={s.tr}>
                <Text style={[s.td, s.cHash]}>{i + 1}</Text>
                <Text style={[s.td, s.cItem]}>{it.description}</Text>
                <Text style={[s.td, s.cHsn]}>{it.hsnCode || '-'}</Text>
                <Text style={[s.td, s.cQty]}>{it.qty} {it.unit || ''}</Text>
                <Text style={[s.td, s.cRate]}>{fmt(it.rate)}</Text>
                <Text style={[s.td, s.cTax]}>{it.taxPercent}%</Text>
                <Text style={[s.td, s.cAmt]}>{fmt(it.total)}</Text>
              </View>
            ))}
          </View>

          {/* Totals */}
          <View style={s.totalsBox}>
            <View style={s.totalRow}><Text>{t('subtotal', lang)}</Text><Text>Rs.{fmt(invoice.subtotal)}</Text></View>
            {invoice.discountTotal > 0 && (
              <View style={s.totalRow}><Text>{t('totalDiscount', lang)}</Text><Text>- Rs.{fmt(invoice.discountTotal)}</Text></View>
            )}
            {totalCgst > 0 && <View style={s.totalRow}><Text>{t('cgst', lang)}</Text><Text>Rs.{fmt(totalCgst)}</Text></View>}
            {totalSgst > 0 && <View style={s.totalRow}><Text>{t('sgst', lang)}</Text><Text>Rs.{fmt(totalSgst)}</Text></View>}
            {totalIgst > 0 && <View style={s.totalRow}><Text>{t('igst', lang)}</Text><Text>Rs.{fmt(totalIgst)}</Text></View>}
            {invoice.roundOff !== 0 && <View style={s.totalRow}><Text>{t('roundOff', lang)}</Text><Text>Rs.{fmt(invoice.roundOff)}</Text></View>}
            <View style={s.grandRow}><Text style={s.bold}>{t('grandTotal', lang)}</Text><Text style={s.bold}>Rs.{fmt(invoice.grandTotal)}</Text></View>
            {totalPaid > 0 && (
              <>
                <View style={s.totalRow}><Text>{t('paid', lang)}</Text><Text>Rs.{fmt(totalPaid)}</Text></View>
                <View style={s.totalRow}><Text style={s.bold}>{t('balance', lang)}</Text><Text style={s.bold}>Rs.{fmt(balance)}</Text></View>
              </>
            )}
          </View>

          {/* Footer */}
          <View style={s.footer}>
            <View style={s.row}>
              <View style={s.col}>
                {invoice.bankName && (
                  <>
                    <Text style={s.label}>{t('bankDetails', lang)}</Text>
                    <Text style={s.text}>{invoice.bankName}</Text>
                    <Text style={s.text}>A/c: {invoice.bankAccountNo} · IFSC: {invoice.bankIfsc}</Text>
                  </>
                )}
                {invoice.termsAndConditions && (
                  <>
                    <Text style={[s.label, { marginTop: 6 }]}>{t('termsAndConditions', lang)}</Text>
                    <Text style={s.text}>{invoice.termsAndConditions}</Text>
                  </>
                )}
              </View>
              <View style={[s.col, { alignItems: 'flex-end' }]}>
                {invoice.signatureUrl && <Image src={invoice.signatureUrl} style={{ width: 80, height: 30, objectFit: 'contain' }} />}
                <Text style={[s.text, s.bold, { marginTop: 4 }]}>{t('signature', lang)}</Text>
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  )
}
