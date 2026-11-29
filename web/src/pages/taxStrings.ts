import { createElement } from 'react'
import { BiText } from '@/bi'
import { useT } from '@/i18n'

export type Pair = { hi: string; en: string }

/** New Tax-tab and worksheet strings. Existing keys (colItem, colAmt, total...) stay in i18n.ts. */
export const S = {
  kpiAssets: { hi: 'कुल संपत्ति (लागत पर)', en: 'Total assets at cost' },
  kpiLiab: { hi: 'देनदारी', en: 'Liabilities' },
  kpiNet: { hi: 'शुद्ध संपदा', en: 'Net worth' },
  kpiDed: { hi: 'दावा की गई कटौती', en: 'Deductions claimed' },
  balTitle: { hi: 'बैलेंस शीट · Schedule AL', en: 'Balance sheet · Schedule AL' },
  asOn: { hi: '{d} तक', en: 'as on {d}' },
  assets: { hi: 'संपत्तियाँ', en: 'Assets' },
  liabilities: { hi: 'देनदारियाँ', en: 'Liabilities' },
  totalAssets: { hi: 'कुल संपत्ति', en: 'Total assets' },
  totalLiab: { hi: 'कुल देनदारी', en: 'Total liabilities' },
  net: { hi: 'शुद्ध संपदा (संपत्ति − देनदारी)', en: 'Net worth (assets − liabilities)' },
  grpA: { hi: 'अचल संपत्ति (ज़मीन-मकान)', en: 'Immovable (land & buildings)' },
  grpB: { hi: 'चल संपत्ति — वित्तीय', en: 'Movable — financial' },
  grpC: { hi: 'अन्य चल संपत्ति', en: 'Other movable' },
  dedTitle: { hi: 'कटौतियाँ · Chapter VI-A', en: 'Deductions · Chapter VI-A' },
  colSection: { hi: 'धारा', en: 'Section' },
  claimed: { hi: 'दावा', en: 'Claimed' },
  limit: { hi: 'सीमा', en: 'Limit' },
  allowed: { hi: 'मान्य', en: 'Allowed' },
  noLimit: { hi: 'कोई सीमा नहीं', en: 'No limit' },
  overBy: { hi: '{x} ज़्यादा: सिर्फ़ सीमा तक मान्य', en: '{x} over: only the limit is allowed' },
  otherInc: { hi: 'अन्य आय · ब्याज', en: 'Other income · interest' },
  rentT: { hi: 'किराया', en: 'Rent' },
  notesT: { hi: 'टिप्पणियाँ', en: 'Notes' },
  entries: { hi: 'प्रविष्टियाँ', en: 'entries' },
  // worksheet (PDF)
  pdfFamily: { hi: 'परिवार', en: 'Family' },
  pdfFy: { hi: 'वित्त वर्ष', en: 'Financial year' },
  pdfAy: { hi: 'निर्धारण वर्ष', en: 'Assessment year' },
  pdfTaxYear: { hi: 'टैक्स वर्ष', en: 'Tax year' },
  pdfAct: { hi: 'नया आयकर अधिनियम 2025', en: 'new Income-tax Act 2025' },
  pdfGen: { hi: 'बनाया गया', en: 'Generated on' },
  pdfNeed: { hi: 'Schedule AL तभी चाहिए जब कुल आय ₹1 करोड़ से ज़्यादा हो', en: 'Schedule AL is required only if total income > ₹1 crore' },
  pdfNotAdvice: { hi: 'टैक्स सलाह नहीं है: CA से confirm करें', en: 'Not tax advice: confirm with your CA' },
  partA: { hi: 'भाग A · Schedule AL — संपत्ति और देनदारी (लागत पर)', en: 'Part A · Schedule AL — Assets and liabilities at cost' },
  partB: { hi: 'भाग B · कटौतियाँ (Chapter VI-A और गृह संपत्ति)', en: 'Part B · Deductions (Chapter VI-A and house property)' },
  partC: { hi: 'भाग C · अन्य स्रोतों से आय (ब्याज) और किराया', en: 'Part C · Income from other sources (interest) and rent' },
  partD: { hi: 'भाग D · प्रविष्टि विवरण', en: 'Part D · Item details' },
  alA: { hi: 'A. अचल संपत्ति', en: 'A. Immovable assets' },
  alB: { hi: 'B. चल संपत्ति', en: 'B. Movable assets' },
  alC: { hi: 'C. संपत्ति से जुड़ी देनदारियाँ', en: 'C. Liabilities in relation to assets' },
  alDeposits: { hi: '(i) बैंक जमा', en: '(i) Deposits in bank' },
  alShares: { hi: '(ii) शेयर और प्रतिभूतियाँ', en: '(ii) Shares and securities' },
  alInsurance: { hi: '(iii) बीमा पॉलिसियाँ', en: '(iii) Insurance policies' },
  alLoans: { hi: '(iv) दिए गए ऋण और अग्रिम', en: '(iv) Loans and advances given' },
  alCash: { hi: '(v) हाथ में नकद', en: '(v) Cash in hand' },
  alJewel: { hi: '(vi) गहने, सोना-चाँदी', en: '(vi) Jewellery, bullion' },
  alArt: { hi: '(vii) पुरातात्त्विक वस्तुएँ, चित्र, मूर्ति, कलाकृति', en: '(vii) Archaeological collections, drawings, painting, sculpture, work of art' },
  alVehicle: { hi: '(viii) वाहन, नाव, जहाज़, विमान', en: '(viii) Vehicles, yachts, boats and aircraft' },
  alNet: { hi: 'शुद्ध (संपत्ति − देनदारी)', en: 'Net (assets − liabilities)' },
  colDesc: { hi: 'विवरण (पता, पिन कोड)', en: 'Description (address, pincode)' },
  colRowAmt: { hi: 'रकम', en: 'Amount' },
  colRowTotal: { hi: 'योग', en: 'Total' },
  colParticulars: { hi: 'विवरण', en: 'Particulars' },
  colReceipt: { hi: 'रसीद ✓', en: 'Receipt ✓' },
  colSec: { hi: 'मद / धारा', en: 'Head / section' },
  colWho: { hi: 'किसे / कहाँ', en: 'Whom / where' },
  colAmt: { hi: 'रकम', en: 'Amount' },
  colDate: { hi: 'तारीख़', en: 'Date' },
  colItem: { hi: 'मद', en: 'Item' },
} satisfies Record<string, Pair>

/** A pair in the reader's language; inside BilingualContext (the print) Hindi carries its English under it. */
export function Tx({ s, vars, className, subClassName, inline }: { s: Pair; vars?: Record<string, string>; className?: string; subClassName?: string; inline?: boolean }) {
  const { lang, bilingual } = useT()
  const f = (x: string) => x.replace(/\{(\w+)\}/g, (_, v) => vars?.[v] ?? '')
  return createElement(BiText, { hi: f(lang === 'en' ? s.en : s.hi), en: bilingual ? f(s.en) : null, className, subClassName, inline })
}
