# Plan: Export / Import for the ITR, "How to" FAQ, Policies

Status: **approved 29 Nov** — asset form: yes · import: Munshi backup only · export format: print/PDF worksheet only (plus a plain Backup JSON download, which import needs). Deadline 30 Nov, 11:59 pm.

## What the research found (29 Nov 2026)

- **Schedule AL** (assets and liabilities) is in ITR-2 and ITR-3. It is required only when total income is **over ₹1 crore** (it was ₹50 lakh; raised from AY 2025-26). Most Munshi families will not need it. Their CA will still want the same list.
- Assets are valued **at cost**, **as on 31 March** of the financial year (FY 2025-26 → 31-03-2026). Joint assets count only your share. Liabilities count only if they relate to assets you list.
- Schedule AL rows:
  - Immovable: land and buildings, with address and cost.
  - Bank deposits, shares and securities, insurance policies, loans and advances given, cash in hand.
  - Jewellery and bullion, art and collectables, vehicles/boats/aircraft.
  - Liabilities against the assets above.
- **The tax portal has no CSV or Excel import.** It takes only a full ITR JSON, which carries a form-specific schema, validation rules and possibly a checksum. Building a JSON that the portal will accept is not realistic by tomorrow. So we export a **CA worksheet** the CA copies from, not an ITR upload file.
- **New Income-tax Act 2025** applies from 1 Apr 2026 (it says "tax year", and 80C becomes §123, 80D §126). The FY 2025-26 return (filed in 2026) still uses the old section numbers. The export shows both.

## 1. Export button (Khata page, top right, next to the ledger)

Tap **Export** → a small dialog:

| Option | Default | Choices |
|---|---|---|
| Year | FY 2025-26 (AY 2026-27) | FY 2025-26, FY 2026-27 (tax year, new Act) |
| Include drafts | off | on/off |

**Formats inside the files** (the same in all three):
- Amounts in whole rupees, with no ₹ sign and no commas, e.g. `35000`. On screen and in print they show as ₹35,000.
- In files, dates are `YYYY-MM-DD` (2026-03-31) so Excel and code sort them. On screen and in print they are `31-03-2026` (Indian).
- The CSV is UTF-8 with a BOM, so Hindi names open correctly in Excel.
- The file name is `munshi-FY2025-26-<type>.csv|json`.

**CSV columns:** `section, itr_schedule, old_section, new_section, item, institution_or_person, date, amount_inr, valuation_date, receipt, note`

**What goes where:**

| Munshi entry | Worksheet section | ITR place |
|---|---|---|
| FD (new_asset) | Bank deposits (cost) | Schedule AL · interest under "Other sources" |
| PPF | 80C + deposits | 80C / §123 |
| LIC premium | 80C + insurance policies | 80C / §123, Schedule AL |
| Health premium | 80D | 80D / §126 |
| Tuition fees | 80C | 80C / §123 |
| Home loan EMI interest | 24(b) | House property |
| Donation | 80G | 80G |
| Loan given − repaid, per person | Loans and advances given | Schedule AL |
| Interest received | Other sources | Schedule OS |
| Rent paid | 80GG / HRA (CA to confirm) | — |

Each section has a total. Deduction sections show the cap (80C ₹1.5 lakh, 24(b) ₹2 lakh, 80D ₹25k / ₹50k for senior citizens) and the line: *"New tax regime: these deductions mostly do not apply, so ask your CA."*

## 2. Assets that voice does not capture yet *(decision A)*

Schedule AL also needs **property, gold/jewellery, vehicles, cash in hand, shares/MF and loans taken**. Proposed: a small **"Add asset / liability" form** on the Khata page. The fields are type, description, cost, date bought, and address and pincode (for property only). It saves to the existing `assets` table. Voice for these comes later.

## 3. Import *(decision B)*

- Accepts **only Munshi's own Backup JSON**, which has `{ app: "munshi", version: 1, exported_at, entries[], assets[] }`. This covers moving to a new phone and restoring after "sab data hata do". It does not read ITR JSON or bank statements (out of scope).
- Before anything changes, it validates the file. Amounts must be integers and ≥ 0, dates must be valid `YYYY-MM-DD`, kinds must be known, and the file must be under 5 MB.
- It then shows a preview ("12 entries, 3 assets — 2 already here, skipped") and needs a tap to confirm. Duplicates are matched on date + kind + amount + person.
- Imported rows are saved as confirmed, and the whole import runs in one transaction.

## 4. "कैसे करें" (How to) — FAQ page

The FAQ is a new tab, in Hindi with an English line under each answer. It has about 10 questions:
1. How to add an entry by speaking (with examples).
2. How to correct or remove a draft: "फीस 35000 हटा दो".
3. Saving: "हाँ" or the ✓ button.
4. How to export for your CA, and which format to pick.
5. What Schedule AL is, and whether I need it (> ₹1 crore).
6. Why assets are at cost and not today's value; what 31 March means.
7. Old vs new tax regime: which deductions count.
8. New Income-tax Act 2025: why 80C now says §123.
9. How to back up and restore (import).
10. How to delete all my data.

## 5. Policies page

The Policies page is reached by a link in the footer and from the Export dialog. It covers:
- **Not tax advice.** Munshi keeps records and the CA decides; "CA से confirm कर लीजिए".
- **Privacy.** Data stays in this app's own database. There are no bank logins, and only the last 4 digits of PAN and account numbers are stored. Speech goes to the browser or Sarvam only when you press the mic.
- **Your rights (DPDP Act 2023).** Consent, use only for your own records, export any time, delete any time ("sab data हटा दो"), and breach notice. These are headline points only, not legal text.
- **Exported files.** The file holds your financial data, so share it only with your CA.

## Files touched

| Area | Files |
|---|---|
| Server | new `server/export.js` (worksheet rows, CSV, JSON, import validation); routes in `server/index.js`; `server/ledger.js` (asset insert/list) |
| Web | `App.tsx` (Export button, tabs), new `web/src/pages/Faq.tsx`, `Policies.tsx`, `ExportDialog.tsx`, `AssetForm.tsx`; strings in `i18n.ts` |
| Tests | `test/export.test.js`: mapping, CSV escaping, totals and caps, the import reject paths, and the duplicate skip |

## Verify before submitting (research could not confirm these)

- The official AY 2026-27 ITR-2 JSON field names. Our JSON uses names copied from an old XSD, so we label it as "mirrors Schedule AL" and do not claim it is portal-ready.
- The text of Notification 41/2025 on the ₹1 crore threshold.
- The deduction caps and new-regime rules, which were written from memory.
- The official old→new section mapping, and the DPDP Rules text.

## Not doing

These are out of scope: an ITR JSON the portal accepts, reading Form 26AS/AIS, importing bank statements, Excel `.xlsx` (CSV opens in Excel), and voice commands for export.
