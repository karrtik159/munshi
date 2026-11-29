import { useT } from '@/i18n'

// Munshi's mark: a red cloth bahi-khata, tied with a turmeric string, मु on the cover.
// Colours live here and in index.css (--brand, --brand-deep, --haldi); keep them in step.
export const Logo = ({ className = 'size-10' }: { className?: string }) => {
  const { lang } = useT()
  return (
  <svg className={`flex-none ${className}`} viewBox="0 0 48 48" aria-hidden="true">
    <rect x="6" y="3" width="36" height="42" rx="6" fill="#a3161f" />
    <path d="M12 3h3v42h-3a6 6 0 0 1-6-6V9a6 6 0 0 1 6-6z" fill="#7a0d15" />
    <rect x="6" y="30" width="36" height="3.5" fill="#f2b632" />
    <circle cx="33" cy="31.75" r="3.2" fill="#f2b632" />
    <text x="27.5" y="20" textAnchor="middle" fontFamily="Mukta, 'Nirmala UI', sans-serif" fontWeight="700" fontSize="18" fill="#f2b632">{lang === 'hi' ? 'मु' : 'M'}</text>
  </svg>
  )
}

// An open bahi-khata with a kalam across it, for empty screens. `lines` are written on the right page.
export const OpenLedger = ({ lines = 3 }: { lines?: number }) => {
  const { lang } = useT()
  return (
  <svg className="h-auto w-full max-w-[300px]" viewBox="0 0 300 190" aria-hidden="true">
    <rect x="8" y="14" width="284" height="166" rx="12" fill="#a3161f" />
    <rect x="20" y="22" width="128" height="150" rx="4" fill="#ffffff" />
    <rect x="152" y="22" width="128" height="150" rx="4" fill="#ffffff" />
    <rect x="146" y="14" width="8" height="166" fill="#7a0d15" />
    {/* the munim's red margin and the turmeric string marker */}
    <rect x="58" y="30" width="2" height="134" fill="#f3c9cc" />
    <rect x="190" y="30" width="2" height="134" fill="#f3c9cc" />
    <rect x="206" y="0" width="7" height="44" rx="2" fill="#f2b632" />
    <text x="84" y="58" textAnchor="middle" fontFamily="Mukta, sans-serif" fontWeight="700" fontSize={lang === 'hi' ? 22 : 17} fill="#a3161f">{lang === 'hi' ? 'शुभ लाभ' : 'Shubh Labh'}</text>
    {[80, 100, 120, 140].map((y) => <rect key={y} x="68" y={y} width="66" height="5" rx="2.5" fill="#eceae6" />)}
    {Array.from({ length: lines }, (_, i) => (
      <g key={i}>
        <rect x="200" y={56 + i * 26} width="44" height="6" rx="3" fill="#d6d9dd" />
        <rect x="250" y={56 + i * 26} width="20" height="6" rx="3" fill="#1b1d1f" />
      </g>
    ))}
    <g transform="rotate(-32 190 150)">
      <rect x="150" y="146" width="96" height="9" rx="4.5" fill="#1b1d1f" />
      <path d="M246 146l16 4.5-16 4.5z" fill="#f2b632" />
    </g>
  </svg>  )
}
