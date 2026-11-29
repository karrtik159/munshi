// Everything Munshi says, in Hindi. Amounts are spoken with amountWords, never by the LLM.
import { amountWords } from './numbers.js';

const COUNT = ['', 'एक चीज़ मिली।', 'दो चीज़ें मिलीं।', 'तीन चीज़ें मिलीं।', 'चार चीज़ें मिलीं।', 'पाँच चीज़ें मिलीं।'];
const CATEGORY = {
  life_insurance: 'जीवन बीमा', health_insurance: 'हेल्थ इंश्योरेंस', tax_saving_investment: 'टैक्स बचत निवेश',
  tuition_fees: 'ट्यूशन फीस', donation: 'दान', home_loan_interest: 'होम लोन ब्याज', rent: 'किराया',
  interest_income: 'ब्याज की आमदनी', unsure: 'कैटेगरी पक्की नहीं',
};
const EXPENSE = { tuition_fees: 'फीस', donation: 'दान', rent: 'किराया', home_loan_interest: 'होम लोन' };

export const category = (taxCategory) => CATEGORY[taxCategory] ?? '';

export function label(d) {
  switch (d.kind) {
    case 'insurance_premium':
      if (d.institution) return `${d.institution} प्रीमियम`;
      return d.tax_category === 'life_insurance' ? 'जीवन बीमा प्रीमियम'
        : d.tax_category === 'health_insurance' ? 'हेल्थ इंश्योरेंस प्रीमियम' : 'प्रीमियम';
    case 'new_asset':
    case 'investment': return [d.institution, d.asset].filter(Boolean).join(' ') || 'निवेश';
    case 'loan_given': return d.person ? `${d.person} को उधार` : 'किसी को उधार';
    case 'loan_repaid': return d.person ? `${d.person} से उधार वापस` : 'उधार वापस';
    case 'expense': return EXPENSE[d.tax_category] ?? 'खर्च';
    default: return d.tax_category === 'interest_income' ? 'ब्याज' : 'आमदनी';
  }
}

function spoken(d) {
  let s = `${label(d)} ${amountWords(d.amount, 'hi')}`;
  if (d.rate) s += `, ${d.rate} प्रतिशत`;
  const m = d.tenure_months;
  if (m) s += m % 12 === 0 ? `, ${m / 12} साल` : `, ${m} महीने`;
  return s;
}

export const readback = (drafts) =>
  `${COUNT[drafts.length] ?? `${drafts.length} चीज़ें मिलीं।`} ${drafts.map(spoken).join(', ')}। सही है?`;
export const saved = () => 'सेव कर दिया।';
export const discarded = () => 'ठीक है, हटा दिया।';
export const unclear = () => 'आवाज़ साफ़ नहीं आई, एक बार फिर बोलिए।';
export const nothingPending = () => 'अभी सेव करने को कुछ नहीं है।';
