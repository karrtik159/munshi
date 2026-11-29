const OFFLINE = 'सर्वर से जुड़ नहीं पाए, फिर कोशिश कीजिए।'

// JSON in/out; throws Error(message) with the server's error text, or a Hindi offline line.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function api<T = any>(url: string, method = 'GET', body?: unknown): Promise<T> {
  let r: Response
  try {
    r = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error(OFFLINE)
  }
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || OFFLINE)
  return j
}

export const OFFLINE_MSG = OFFLINE
export const dmy = (d: string) => (d ? d.split('-').reverse().join('-') : '')
const INR = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
export const inr = (n: number) => INR.format(n)
