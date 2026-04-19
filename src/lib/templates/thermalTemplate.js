import React from 'react'
import { Document, Page, Text, View, Image, StyleSheet } from '@react-pdf/renderer'
import { t, docTypeLabel } from '../invoiceLabels'

/**
 * Thermal 80mm receipt template — for POS / counter printers.
 * Page width 226pt = 80mm, single column, no logo image (saves ribbon),
 * monospace-friendly Courier so columns align on cheap printers.
 */
const W = 226 // 80mm in PDF points

const s = StyleSheet.create({
  page: { width: W, padding: 8, fontSize: 9, fontFamily: 'Courier', color: '#000' },
  center: { textAlign: 'center' },
  bold: { fontFamily: 'Courier-Bold' },
  large: { fontSize: 11 },
  divider: { borderBottomWidth: 0.7, borderColor: '#000', borderStyle: 'dashed', marginVertical: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  itemHead: { flexDirection: 'row', borderBottomWidth: 0.7, borderColor: '#000', paddingBottom: 2, marginBottom: 2 },
  cName: { width: '50%' },
  cQty:  { width: '15%', textAlign: 'right' },
  cRate: { width: '15%', textAlign: 'right' },
  cAmt:  { width: '20%', textAlign: 'right' },
  small: { fontSize: 8 },
})

const fmt = (n) => Number(n || 0).toFixed(2)

export default function ThermalTemplate({ invoice, totalPaid = 0, balance = 0 }) {
  const lang = invoice.language || 'en'
  const items = invoice.items || []
  const totalCgst = items.reduce((s, i) => s + (i.cgst || 0), 0)
  const totalSgst = items.reduce((s, i) => s + (i.sgst || 0), 0)
  const totalIgst = items.reduce((s, i) => s + (i.igst || 0), 0)

  return (
    <Document>
      <Page size={[W, 800]} style={s.page}>
        {/* Header */}
        <Text style={[s.center, s.bold, s.large]}>{invoice.companyName || ''}</Text>
        {invoice.companyAddress && <Text style={s.center}>{invoice.companyAddress}</Text>}
        {invoice.companyGstin && <Text style={s.center}>GSTIN: {invoice.companyGstin}</Text>}
        {invoice.companyPhone && <Text style={s.center}>{invoice.companyPhone}</Text>}

        <View style={s.divider} />
        <Text style={[s.center, s.bold]}>{docTypeLabel(invoice.documentType, lang).toUpperCase()}</Text>
        <View style={s.divider} />

        {/* Meta */}
        <View style={s.row}><Text>{t('invoiceNo', lang)}:</Text><Text style={s.bold}>{invoice.invoiceNumber}</Text></View>
        <View style={s.row}><Text>{t('date', lang)}:</Text><Text>{new Date(invoice.invoiceDate).toLocaleDateString('en-IN')}</Text></View>
        {invoice.client?.clientName && (
          <View style={s.row}><Text>{t('billTo', lang)}:</Text><Text style={s.bold}>{invoice.client.clientName}</Text></View>
        )}
        {invoice.client?.phone && (
          <View style={s.row}><Text>Mob:</Text><Text>{invoice.client.phone}</Text></View>
        )}

        <View style={s.divider} />

        {/* Items */}
        <View style={s.itemHead}>
          <Text style={[s.bold, s.cName]}>{t('item', lang)}</Text>
          <Text style={[s.bold, s.cQty]}>{t('qty', lang)}</Text>
          <Text style={[s.bold, s.cRate]}>{t('rate', lang)}</Text>
          <Text style={[s.bold, s.cAmt]}>{t('amount', lang)}</Text>
        </View>

        {items.map((it, i) => (
          <View key={i} style={s.row}>
            <Text style={s.cName}>{it.description}</Text>
            <Text style={s.cQty}>{it.qty}</Text>
            <Text style={s.cRate}>{fmt(it.rate)}</Text>
            <Text style={s.cAmt}>{fmt(it.total)}</Text>
          </View>
        ))}

        <View style={s.divider} />

        {/* Totals */}
        <View style={s.row}><Text>{t('subtotal', lang)}</Text><Text>Rs.{fmt(invoice.subtotal)}</Text></View>
        {invoice.discountTotal > 0 && (
          <View style={s.row}><Text>{t('totalDiscount', lang)}</Text><Text>-Rs.{fmt(invoice.discountTotal)}</Text></View>
        )}
        {totalCgst > 0 && <View style={s.row}><Text>{t('cgst', lang)}</Text><Text>Rs.{fmt(totalCgst)}</Text></View>}
        {totalSgst > 0 && <View style={s.row}><Text>{t('sgst', lang)}</Text><Text>Rs.{fmt(totalSgst)}</Text></View>}
        {totalIgst > 0 && <View style={s.row}><Text>{t('igst', lang)}</Text><Text>Rs.{fmt(totalIgst)}</Text></View>}
        {invoice.roundOff !== 0 && <View style={s.row}><Text>{t('roundOff', lang)}</Text><Text>Rs.{fmt(invoice.roundOff)}</Text></View>}

        <View style={s.divider} />
        <View style={s.row}>
          <Text style={[s.bold, s.large]}>{t('grandTotal', lang)}</Text>
          <Text style={[s.bold, s.large]}>Rs.{fmt(invoice.grandTotal)}</Text>
        </View>
        <View style={s.divider} />

        {totalPaid > 0 && (
          <>
            <View style={s.row}><Text>{t('paid', lang)}</Text><Text>Rs.{fmt(totalPaid)}</Text></View>
            <View style={s.row}><Text style={s.bold}>{t('balance', lang)}</Text><Text style={s.bold}>Rs.{fmt(balance)}</Text></View>
            <View style={s.divider} />
          </>
        )}

        {invoice.upiQrUrl && (
          <View style={{ alignItems: 'center', marginTop: 6 }}>
            <Text style={s.small}>{t('payByUpi', lang)}</Text>
            <Image src={invoice.upiQrUrl} style={{ width: 90, height: 90 }} />
          </View>
        )}

        <Text style={[s.center, s.small, { marginTop: 8 }]}>** Thank You **</Text>
      </Page>
    </Document>
  )
}
