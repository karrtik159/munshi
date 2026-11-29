// Pastel tint (background) + dark ink of the same hue; `mid` is for chart bars.
export type Tone = { bg: string; ink: string; mid: string }

const TONES: Record<string, Tone> = {
  life_insurance: { bg: '#fde6ea', ink: '#8a1230', mid: '#d9486a' },
  health_insurance: { bg: '#d6f0ec', ink: '#0b524a', mid: '#1f9d8e' },
  interest_income: { bg: '#dce8fb', ink: '#134a99', mid: '#3b7be0' },
  tax_saving_investment: { bg: '#dcf1de', ink: '#1b5a24', mid: '#3c9a48' },
  tuition_fees: { bg: '#fdeccb', ink: '#744400', mid: '#e09a1a' },
  donation: { bg: '#d9eefb', ink: '#0b4d70', mid: '#3aa0d6' },
  home_loan_interest: { bg: '#efe4d3', ink: '#5a3d1c', mid: '#b08a5a' },
  rent: { bg: '#efe4d3', ink: '#5a3d1c', mid: '#b08a5a' },
  loans: { bg: '#e1e6ee', ink: '#2f3b50', mid: '#6b7a96' },
  other: { bg: '#ebebeb', ink: '#3d3d3d', mid: '#9a9a9a' },
}

type Row = { tax_category?: string; kind?: string }

// Loans are told apart by kind; the server gives them no tax category of their own.
export const catKey = (e: Row) =>
  e.kind === 'loan_given' || e.kind === 'loan_repaid' ? 'loans' : TONES[e.tax_category ?? ''] ? e.tax_category! : 'other'

export const tone = (e: Row) => TONES[catKey(e)]
