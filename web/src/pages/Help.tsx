import { ChevronDown } from 'lucide-react'
import { Bi } from '@/bi'
import { useT } from '@/i18n'

type L = { hi: string; en: string }
type Item = { q: L; a: L }

const FAQ: Item[] = [
  { q: { hi: 'बोलकर एंट्री कैसे जोड़ें?', en: 'How do I add an entry by speaking?' },
    a: { hi: 'बोलिए पन्ने पर माइक दबाइए और बोलिए, जैसे "LIC का प्रीमियम 24 हज़ार भरा" या "सुरेश भाई को 50 हज़ार उधार दिए"। या नीचे लिखकर भेजिए।',
         en: 'On the Speak page tap the mic and say, for example, "paid LIC premium 24 thousand" or "lent Suresh bhai 50 thousand". Or type it below and send.' } },
  { q: { hi: 'ग़लत एंट्री कैसे हटाएँ या ठीक करें?', en: 'How do I remove or fix a wrong entry?' },
    a: { hi: 'सेव से पहले बोलिए "फीस 35000 हटा दो", या हटाएँ बटन दबाइए। फिर सही रकम दोबारा बोलिए।',
         en: 'Before saving, say "remove fees 35000", or tap Remove. Then say the correct amount again.' } },
  { q: { hi: 'एंट्री सेव कैसे करें?', en: 'How do I save an entry?' },
    a: { hi: 'बोलिए "हाँ" या "सही है, सेव करें" बटन दबाइए। सेव होने तक एंट्री सिर्फ़ draft रहती है।',
         en: 'Say "yes" or tap "Looks right, save". Until it is saved, an entry stays a draft.' } },
  { q: { hi: 'CA के लिए टैक्स पन्ना कैसे निकालें?', en: 'How do I get the tax page for my CA?' },
    a: { hi: 'टैक्स टैब खोलिए, साल चुनिए, फिर "प्रिंट / PDF" दबाइए और प्रिंटर की जगह "Save as PDF" चुनिए। यह CA के लिए worksheet है, पोर्टल पर सीधे अपलोड होने वाली फ़ाइल नहीं।',
         en: 'Open the Tax tab, pick the year, tap "Print / PDF", and choose "Save as PDF" instead of a printer. It is a worksheet for your CA, not a file you can upload straight to the portal.' } },
  { q: { hi: 'Schedule AL क्या है, क्या मुझे चाहिए?', en: 'What is Schedule AL, and do I need it?' },
    a: { hi: 'Schedule AL संपत्ति और कर्ज़ की सूची है (ITR-2, ITR-3)। यह सिर्फ़ तब चाहिए जब कुल आमदनी ₹1 करोड़ से ज़्यादा हो (AY 2025-26 से)। ज़्यादातर परिवारों को नहीं चाहिए, फिर भी CA यही सूची माँगेगा।',
         en: 'Schedule AL is a list of assets and liabilities (ITR-2, ITR-3). It is needed only if total income is above ₹1 crore (from AY 2025-26). Most families do not need it, but your CA may still ask for this list.' } },
  { q: { hi: 'संपत्ति आज के भाव पर क्यों नहीं, और 31 मार्च का क्या मतलब है?', en: "Why not today's value, and what does 31 March mean?" },
    a: { hi: 'संपत्ति खरीद के दाम (cost) पर लिखी जाती है, आज के भाव पर नहीं, और उस हाल में जैसी वह 31 मार्च को थी (FY 2025-26 के लिए 31-03-2026)।',
         en: "Assets are listed at cost (the purchase price), not today's value, and as they stood on 31 March (31-03-2026 for FY 2025-26)." } },
  { q: { hi: 'पुराना और नया टैक्स सिस्टम: कौन सी छूट मिलती है?', en: 'Old and new tax regime: which deductions apply?' },
    a: { hi: 'नए सिस्टम में 80C, 80D और 24(b) की छूट ज़्यादातर नहीं मिलती। कौन सा सिस्टम आपके लिए ठीक है, यह CA से confirm कीजिए।',
         en: 'The new regime mostly does not allow the 80C, 80D and 24(b) deductions. Confirm with your CA which regime suits you.' } },
  { q: { hi: '80C अब §123 क्यों लिखा है?', en: 'Why does 80C now say §123?' },
    a: { hi: 'नया Income-tax Act 2025, 1 अप्रैल 2026 से लागू है: 80C अब §123 और 80D अब §126। पर FY 2025-26 का रिटर्न अब भी पुराने नंबर इस्तेमाल करता है। worksheet में दोनों दिखते हैं।',
         en: 'The Income-tax Act 2025 applies from 1 April 2026: 80C is now §123 and 80D is now §126. But the FY 2025-26 return still uses the old numbers. The worksheet shows both.' } },
  { q: { hi: 'बैकअप कैसे लें और वापस कैसे लाएँ?', en: 'How do I back up and restore?' },
    a: { hi: 'टैक्स टैब में "बैकअप डाउनलोड" से फ़ाइल रख लीजिए। नए फ़ोन पर "बैकअप से लाएँ" से वही फ़ाइल चुनिए। सिर्फ़ मुंशी की अपनी बैकअप फ़ाइल चलती है। पहले preview दिखता है, फिर आपकी हाँ पर ही कुछ जुड़ता है।',
         en: 'In the Tax tab, keep the file from "Download backup". On a new phone, choose that file with "Restore from backup". Only Munshi\'s own backup file works. A preview is shown first, and nothing is added until you say yes.' } },
  { q: { hi: 'अपना सारा डेटा कैसे हटाएँ?', en: 'How do I delete all my data?' },
    a: { hi: 'मुंशी से बोलिए "सब डेटा हटा दो"। हटाने से पहले बैकअप ले लीजिए, क्योंकि हटाया हुआ वापस नहीं आता।',
         en: 'Tell Munshi "delete all my data". Take a backup first, because deleted data cannot be brought back.' } },
]

const POLICY: Item[] = [
  { q: { hi: 'टैक्स सलाह नहीं', en: 'Not tax advice' },
    a: { hi: 'मुंशी सिर्फ़ हिसाब रखता है। टैक्स का फ़ैसला आपका CA करेगा: "CA से confirm कर लीजिए"।',
         en: 'Munshi only keeps your records. Your CA decides on tax: "confirm with your CA".' } },
  { q: { hi: 'आपकी निजता', en: 'Your privacy' },
    a: { hi: 'आपका डेटा इस ऐप के अपने डेटाबेस में रहता है। कोई बैंक लॉगिन नहीं माँगा जाता। PAN और खाता नंबर के सिर्फ़ आख़िरी 4 अंक रखे जाते हैं। आवाज़ सिर्फ़ तब भेजी जाती है जब आप माइक दबाते हैं।',
         en: "Your data stays in this app's own database. No bank login is asked for. Only the last 4 digits of PAN and account numbers are kept. Your voice is sent only when you press the mic." } },
  { q: { hi: 'आपके अधिकार (DPDP Act 2023)', en: 'Your rights (DPDP Act 2023)' },
    a: { hi: 'आपकी सहमति से ही डेटा लिया जाता है। सिर्फ़ आपके अपने हिसाब के लिए इस्तेमाल होता है। जब चाहें एक्सपोर्ट कर सकते हैं, जब चाहें हटवा सकते हैं। डेटा लीक होने पर आपको बताया जाएगा। ये मुख्य बातें हैं, कानूनी पाठ नहीं।',
         en: 'Data is taken only with your consent and used only for your own records. You can export or delete it any time. You will be told if data leaks. These are the headline points, not legal text.' } },
  { q: { hi: 'एक्सपोर्ट की हुई फ़ाइलें', en: 'Exported files' },
    a: { hi: 'PDF और बैकअप फ़ाइल में आपका वित्तीय डेटा होता है। इन्हें सिर्फ़ अपने CA के साथ साझा कीजिए।',
         en: 'The PDF and backup file hold your financial data. Share them only with your CA.' } },
]

function Items({ items }: { items: Item[] }) {
  const { lang } = useT()
  const hi = lang === 'hi'
  return (
    <div className="grid gap-3">
      {items.map(({ q, a }) => (
        <details key={q.en} className="group paper">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 text-xl font-medium leading-snug [&::-webkit-details-marker]:hidden">
            <span>
              <span>{hi ? q.hi : q.en}</span>
              {hi && <span lang="en" className="block text-[0.8em] font-normal text-muted-foreground">{q.en}</span>}
            </span>
            <ChevronDown className="size-5 flex-none transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="grid gap-2 px-5 pb-5 pt-1 text-lg">
            <p>{hi ? a.hi : a.en}</p>
            {hi && <p lang="en" className="text-[0.889rem] text-muted-foreground">{a.en}</p>}
          </div>
        </details>
      ))}
    </div>
  )
}

export function Help() {
  return (
    <div className="grid gap-8">
      <section aria-labelledby="h-faq" className="grid gap-4">
        <h1 id="h-faq" className="text-[1.778rem] font-extrabold tracking-tight"><Bi k="helpTitle" /></h1>
        <Items items={FAQ} />
      </section>
      <section aria-labelledby="h-policy" className="grid gap-4">
        <h2 id="h-policy" className="text-[1.778rem] font-extrabold tracking-tight"><Bi k="policyTitle" /></h2>
        <Items items={POLICY} />
      </section>
    </div>
  )
}
