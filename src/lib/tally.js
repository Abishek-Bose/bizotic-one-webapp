// Minimal, dependency-free parser for Tally XML master exports.
// Tally exports an <ENVELOPE> containing <TALLYMESSAGE> blocks with <LEDGER>
// masters. We extract party ledgers (customers/suppliers) into normalized rows
// the clients importer can upsert. Voucher/daybook data is intentionally
// ignored (masters + opening balances only).

function decodeEntities(s) {
  return String(s ?? '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .trim()
}

// First inner value of any of the given tag names within a block.
function tag(block, ...names) {
  for (const name of names) {
    const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'))
    if (m) return decodeEntities(m[1])
  }
  return ''
}

// Attribute value from the opening <LEDGER ...> tag.
function attr(openTag, name) {
  const m = openTag.match(new RegExp(`${name}\\s*=\\s*"([^"]*)"`, 'i'))
  return m ? decodeEntities(m[1]) : ''
}

// Ledgers we treat as importable parties. Skip obvious system/account ledgers.
const PARTY_PARENT = /(debtor|creditor|customer|supplier|sundry)/i
const SYSTEM_NAME = /^(cash|profit\s*&?\s*loss|bank|capital|sales|purchase|duties|cgst|sgst|igst|round|discount)/i

export function parseTallyXml(buffer) {
  const xml = Buffer.isBuffer(buffer) ? buffer.toString('utf8') : String(buffer)
  const rows = []
  const errors = []

  // Match each <LEDGER ...> ... </LEDGER> block (capture the open tag too).
  const re = /<LEDGER\b([^>]*)>([\s\S]*?)<\/LEDGER>/gi
  let m
  let index = 0
  while ((m = re.exec(xml)) !== null) {
    index++
    try {
      const openTag = m[1]
      const block = m[2]
      const name = attr(`<LEDGER ${openTag}>`, 'NAME') || tag(block, 'LEDGERNAME', 'NAME')
      if (!name) { continue }

      const parent = tag(block, 'PARENT')
      const gstin = tag(block, 'PARTYGSTIN', 'GSTREGISTRATIONNUMBER', 'GSTIN')

      // Keep only plausible parties: under a debtor/creditor group OR carrying a
      // GSTIN. Drop system ledgers.
      const looksLikeParty = PARTY_PARENT.test(parent) || Boolean(gstin)
      if (!looksLikeParty || SYSTEM_NAME.test(name)) continue

      const rawOpening = tag(block, 'OPENINGBALANCE')
      const openingBalance = rawOpening ? Math.abs(parseFloat(rawOpening.replace(/[^\d.\-]/g, '')) || 0) : 0

      const addressParts = []
      const addrRe = /<ADDRESS>([\s\S]*?)<\/ADDRESS>/gi
      let a
      while ((a = addrRe.exec(block)) !== null) addressParts.push(decodeEntities(a[1]))

      rows.push({
        clientName: name,
        gstin: gstin || null,
        state: tag(block, 'LEDSTATENAME', 'PRIORSTATENAME', 'STATENAME') || null,
        email: tag(block, 'EMAIL') || null,
        phone: tag(block, 'LEDGERMOBILE', 'LEDGERPHONE', 'LEDGERCONTACT') || null,
        billingAddress: addressParts.join(', ') || null,
        openingBalance,
        parent: parent || null,
      })
    } catch (e) {
      errors.push({ index, error: e.message })
    }
  }

  return { rows, errors }
}
