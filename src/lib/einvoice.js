/**
 * E-INVOICE (IRN) PROVIDER INTERFACE
 * ===================================
 * The Indian e-invoice system requires every invoice above the turnover
 * threshold (currently ₹5 Cr B2B) to be registered with the Invoice
 * Registration Portal (IRP), which returns:
 *   - IRN (64-char hash)
 *   - Acknowledgement number + date
 *   - Signed JSON + Signed QR code (base64 PNG)
 *
 * Direct IRP integration requires:
 *   - GSTIN whitelisted with NIC
 *   - GSP credentials (or sandbox account)
 *   - HMAC payload signing
 *   - JWT session management
 *
 * Most production apps use a GSP/ASP provider (ClearTax, Cygnet, Masters
 * India, Tally, etc.) — they wrap the auth + signing complexity behind a
 * single REST endpoint.
 *
 * This file defines the provider INTERFACE. Drop in the real call inside
 * `provider.generate()` once you've signed up with a GSP.
 *
 * ENV VARS expected:
 *   EINVOICE_PROVIDER         "stub" | "cleartax" | "masters_india" | "cygnet"
 *   EINVOICE_API_URL          provider base URL
 *   EINVOICE_API_KEY          provider API key
 *   EINVOICE_USERNAME         your GSP username
 *   EINVOICE_PASSWORD         your GSP password
 *   EINVOICE_GSTIN            your business GSTIN registered with IRP
 */

function buildPayload(invoice) {
  const sellerStateCode = (invoice.companyGstin || '').slice(0, 2) || '00'
  const buyerStateCode  = (invoice.client?.gstin || '').slice(0, 2) || '00'

  return {
    Version: '1.1',
    TranDtls: {
      TaxSch:  'GST',
      SupTyp:  invoice.gstType === 'IGST' ? 'B2B' : 'B2B',
      RegRev:  'N',
      EcmGstin: null,
      IgstOnIntra: 'N',
    },
    DocDtls: {
      Typ: invoice.documentType === 'CREDIT_NOTE' ? 'CRN' : 'INV',
      No:  invoice.invoiceNumber,
      Dt:  new Date(invoice.invoiceDate).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }).replace(/\//g, '/'), // dd/MM/yyyy
    },
    SellerDtls: {
      Gstin: invoice.companyGstin,
      LglNm: invoice.companyName,
      Addr1: invoice.companyAddress?.slice(0, 100) || '',
      Loc:   invoice.companyState?.slice(0, 50) || '',
      Pin:   parseInt((invoice.companyAddress?.match(/\b\d{6}\b/) || [])[0] || '110001', 10),
      Stcd:  sellerStateCode,
    },
    BuyerDtls: {
      Gstin: invoice.client?.gstin || 'URP',
      LglNm: invoice.client?.clientName,
      Pos:   buyerStateCode,
      Addr1: invoice.client?.billingAddress?.slice(0, 100) || '',
      Loc:   invoice.client?.state?.slice(0, 50) || '',
      Pin:   parseInt((invoice.client?.billingAddress?.match(/\b\d{6}\b/) || [])[0] || '110001', 10),
      Stcd:  buyerStateCode,
    },
    ItemList: (invoice.items || []).map((it, idx) => ({
      SlNo:     String(idx + 1),
      PrdDesc:  it.description,
      IsServc:  'N',
      HsnCd:    it.hsnCode || '0000',
      Qty:      it.qty,
      Unit:     (it.unit || 'NOS').toUpperCase().slice(0, 8),
      UnitPrice: it.rate,
      TotAmt:    Math.round((it.rate * it.qty) * 100) / 100,
      Discount:  it.discountAmount || 0,
      AssAmt:    it.taxableAmount || (it.rate * it.qty - (it.discountAmount || 0)),
      GstRt:     it.taxPercent,
      IgstAmt:   it.igst,
      CgstAmt:   it.cgst,
      SgstAmt:   it.sgst,
      TotItemVal: it.total,
    })),
    ValDtls: {
      AssVal:    invoice.subtotal,
      CgstVal:   invoice.items?.reduce((s, i) => s + (i.cgst || 0), 0) || 0,
      SgstVal:   invoice.items?.reduce((s, i) => s + (i.sgst || 0), 0) || 0,
      IgstVal:   invoice.items?.reduce((s, i) => s + (i.igst || 0), 0) || 0,
      Discount:  invoice.discountTotal || 0,
      RndOffAmt: invoice.roundOff || 0,
      TotInvVal: invoice.grandTotal,
    },
  }
}

// === STUB provider — for local dev. Returns predictable mock IRN + QR. ===
const stubProvider = {
  async generate(invoice) {
    const payload = buildPayload(invoice)
    const fake = (s) => Buffer.from(s).toString('base64').slice(0, 64).padEnd(64, '0')
    return {
      irn:           fake(invoice.invoiceNumber + '|' + invoice.invoiceDate),
      ackNumber:     'ACK' + Date.now().toString().slice(-10),
      ackDate:       new Date().toISOString(),
      signedQrCode:  Buffer.from(JSON.stringify({
        Irn: fake(invoice.invoiceNumber).slice(0, 64),
        SellerGstin: invoice.companyGstin,
        BuyerGstin: invoice.client?.gstin || 'URP',
        DocNo: invoice.invoiceNumber,
        TotInvVal: invoice.grandTotal,
      })).toString('base64'),
      raw: { payload, mock: true },
    }
  },
  async cancel(_irn, _reason) {
    return { cancelled: true, mock: true }
  },
}

// === Add real providers below — wire to your GSP of choice ===
// const cleartaxProvider = { async generate(inv) { /* call ClearTax */ } }
// const cygnetProvider   = { async generate(inv) { /* call Cygnet  */ } }

function pickProvider() {
  const name = process.env.EINVOICE_PROVIDER || 'stub'
  switch (name) {
    // case 'cleartax':       return cleartaxProvider
    // case 'cygnet':         return cygnetProvider
    // case 'masters_india':  return mastersProvider
    default:                  return stubProvider
  }
}

/**
 * Generate IRN for an invoice. Returns provider response object.
 * Caller must persist irn/ackNumber/ackDate/signedQrCode on the Invoice row.
 */
export async function generateIRN(invoice) {
  const provider = pickProvider()
  return provider.generate(invoice)
}

/**
 * Cancel an existing IRN. Must be done within 24 hrs as per IRP rules.
 */
export async function cancelIRN(irn, reason) {
  const provider = pickProvider()
  return provider.cancel(irn, reason)
}

export { buildPayload }
