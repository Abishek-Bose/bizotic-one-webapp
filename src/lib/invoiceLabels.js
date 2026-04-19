/**
 * Multi-language labels used across PDF invoice templates.
 * Add a language by adding a key to each entry.
 */
export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी (Hindi)' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'gu', label: 'ગુજરાતી (Gujarati)' },
  { code: 'mr', label: 'मराठी (Marathi)' },
]

const DICT = {
  taxInvoice:        { en: 'Tax Invoice',          hi: 'कर चालान',         bn: 'কর চালান',         ta: 'வரி விலைப்பட்டியல்', gu: 'કર બિલ',           mr: 'कर चलन' },
  estimate:          { en: 'Estimate',             hi: 'अनुमान',             bn: 'প্রাক্কলন',          ta: 'மதிப்பீடு',           gu: 'અંદાજ',            mr: 'अंदाज' },
  proforma:          { en: 'Proforma Invoice',     hi: 'प्रोफार्मा चालान',    bn: 'প্রোফর্মা চালান',   ta: 'புரொஃபார்மா',         gu: 'પ્રોફોર્મા',          mr: 'प्रोफॉर्मा' },
  creditNote:        { en: 'Credit Note',          hi: 'क्रेडिट नोट',         bn: 'ক্রেডিট নোট',       ta: 'வரவு குறிப்பு',       gu: 'ક્રેડિટ નોટ',         mr: 'क्रेडिट नोट' },
  deliveryChallan:   { en: 'Delivery Challan',     hi: 'डिलीवरी चालान',      bn: 'ডেলিভারি চালান',   ta: 'டெலிவரி சலான்',       gu: 'ડિલિવરી ચલાન',     mr: 'डिलिव्हरी चलन' },
  saleOrder:         { en: 'Sale Order',           hi: 'बिक्री आदेश',         bn: 'বিক্রয় আদেশ',      ta: 'விற்பனை ஆர்டர்',     gu: 'વેચાણ ઓર્ડર',       mr: 'विक्री ऑर्डर' },
  billTo:            { en: 'Bill To',              hi: 'बिल प्राप्तकर्ता',    bn: 'বিল প্রাপক',        ta: 'பெறுநர்',              gu: 'બિલ ગ્રાહક',        mr: 'बिलधारक' },
  shipTo:            { en: 'Ship To',              hi: 'डिलीवरी पता',        bn: 'প্রেরণ ঠিকানা',     ta: 'அனுப்புநர்',          gu: 'મોકલવાનું',         mr: 'पाठविण्यासाठी' },
  invoiceNo:         { en: 'Invoice No',           hi: 'चालान सं.',           bn: 'চালান নং',          ta: 'பில் எண்',             gu: 'બિલ નં.',            mr: 'बिल क्र.' },
  date:              { en: 'Date',                 hi: 'दिनांक',              bn: 'তারিখ',             ta: 'தேதி',                  gu: 'તારીખ',              mr: 'दिनांक' },
  dueDate:           { en: 'Due Date',             hi: 'देय तिथि',            bn: 'নির্ধারিত তারিখ',   ta: 'நிலுவைத் தேதி',       gu: 'દેય તારીખ',          mr: 'देय तारीख' },
  item:              { en: 'Item',                 hi: 'वस्तु',               bn: 'আইটেম',             ta: 'பொருள்',                gu: 'આઈટમ',               mr: 'वस्तू' },
  hsn:               { en: 'HSN',                  hi: 'HSN',                 bn: 'HSN',               ta: 'HSN',                   gu: 'HSN',                mr: 'HSN' },
  qty:               { en: 'Qty',                  hi: 'मात्रा',              bn: 'পরিমাণ',            ta: 'அளவு',                  gu: 'જથ્થો',               mr: 'प्रमाण' },
  unit:              { en: 'Unit',                 hi: 'इकाई',                bn: 'একক',               ta: 'அலகு',                  gu: 'એકમ',                mr: 'एकक' },
  rate:              { en: 'Rate',                 hi: 'दर',                  bn: 'হার',                ta: 'விலை',                 gu: 'ભાવ',                mr: 'दर' },
  discount:          { en: 'Disc',                 hi: 'छूट',                  bn: 'ছাড়',                ta: 'தள்ளுபடி',             gu: 'ડિસ્કાઉન્ટ',         mr: 'सवलत' },
  tax:               { en: 'Tax',                  hi: 'कर',                  bn: 'কর',                ta: 'வரி',                   gu: 'ટેક્સ',                mr: 'कर' },
  amount:            { en: 'Amount',               hi: 'राशि',                bn: 'পরিমাণ',            ta: 'தொகை',                  gu: 'રકમ',                mr: 'रक्कम' },
  subtotal:          { en: 'Subtotal',             hi: 'उप योग',              bn: 'উপ-মোট',           ta: 'மொத்தம்',               gu: 'સબટોટલ',            mr: 'उप-एकूण' },
  cgst:              { en: 'CGST',                 hi: 'CGST',                bn: 'CGST',              ta: 'CGST',                  gu: 'CGST',               mr: 'CGST' },
  sgst:              { en: 'SGST',                 hi: 'SGST',                bn: 'SGST',              ta: 'SGST',                  gu: 'SGST',               mr: 'SGST' },
  igst:              { en: 'IGST',                 hi: 'IGST',                bn: 'IGST',              ta: 'IGST',                  gu: 'IGST',               mr: 'IGST' },
  totalDiscount:     { en: 'Total Discount',       hi: 'कुल छूट',              bn: 'মোট ছাড়',           ta: 'மொத்த தள்ளுபடி',       gu: 'કુલ ડિસ્કાઉન્ટ',     mr: 'एकूण सवलत' },
  totalTax:          { en: 'Total Tax',            hi: 'कुल कर',              bn: 'মোট কর',            ta: 'மொத்த வரி',             gu: 'કુલ ટેક્સ',            mr: 'एकूण कर' },
  roundOff:          { en: 'Round Off',            hi: 'राउंड ऑफ',            bn: 'রাউন্ড অফ',         ta: 'ரவுண்ட் ஆஃப்',          gu: 'રાઉન્ડ ઓફ',          mr: 'राऊंड ऑफ' },
  grandTotal:        { en: 'Grand Total',          hi: 'कुल योग',              bn: 'সর্বমোট',           ta: 'மொத்தம்',               gu: 'કુલ રકમ',            mr: 'एकूण' },
  paid:              { en: 'Paid',                 hi: 'भुगतान हुआ',          bn: 'পরিশোধিত',          ta: 'செலுத்தப்பட்டது',       gu: 'ચૂકવેલ',              mr: 'भरलेले' },
  balance:           { en: 'Balance',              hi: 'शेष',                  bn: 'ব্যাল্যান্স',         ta: 'மிச்சம்',                gu: 'બેલેન્સ',              mr: 'शिल्लक' },
  amountInWords:     { en: 'Amount in Words',      hi: 'शब्दों में राशि',     bn: 'কথায় টাকা',        ta: 'எழுத்தில் தொகை',       gu: 'શબ્દોમાં રકમ',       mr: 'शब्दात रक्कम' },
  bankDetails:       { en: 'Bank Details',         hi: 'बैंक विवरण',          bn: 'ব্যাংক বিবরণ',     ta: 'வங்கி விவரம்',          gu: 'બેંક વિગતો',          mr: 'बँक तपशील' },
  termsAndConditions:{ en: 'Terms & Conditions',   hi: 'नियम व शर्तें',       bn: 'শর্তাবলী',          ta: 'நிபந்தனைகள்',           gu: 'નિયમો અને શરતો',    mr: 'अटी व शर्ती' },
  signature:         { en: 'Authorised Signature', hi: 'अधिकृत हस्ताक्षर',   bn: 'অনুমোদিত স্বাক্ষর', ta: 'அதிகாரப்பூர்வ கையொப்பம்', gu: 'અધિકૃત સહી',         mr: 'अधिकृत स्वाक्षरी' },
  payByUpi:          { en: 'Scan to Pay (UPI)',    hi: 'UPI से भुगतान करें',  bn: 'UPI দিয়ে পরিশোধ', ta: 'UPI வழியாக செலுத்து', gu: 'UPI દ્વારા ચૂકવો',   mr: 'UPI ने भरा' },
}

export function t(key, lang = 'en') {
  const row = DICT[key]
  if (!row) return key
  return row[lang] || row.en || key
}

export function docTypeLabel(documentType, lang = 'en') {
  switch (documentType) {
    case 'ESTIMATE':         return t('estimate', lang)
    case 'PROFORMA':         return t('proforma', lang)
    case 'CREDIT_NOTE':      return t('creditNote', lang)
    case 'DELIVERY_CHALLAN': return t('deliveryChallan', lang)
    case 'SALE_ORDER':       return t('saleOrder', lang)
    default:                 return t('taxInvoice', lang)
  }
}
