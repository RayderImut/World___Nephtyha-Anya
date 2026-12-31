import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Globe, Search, Sparkles } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

interface GlobalLanguageOption {
  code: string
  name: string
  nativeName: string
  region: string
  recommended?: boolean
  keywords: string
}

const GLOBAL_LANGUAGES: GlobalLanguageOption[] = [
  {
    code: 'id',
    name: 'Indonesian',
    nativeName: 'Bahasa Indonesia',
    region: 'Indonesia (ID)',
    recommended: true,
    keywords: 'id indo indonesia bahasa melayu nusantara',
  },
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    region: 'International (EN)',
    recommended: true,
    keywords: 'en eng english inggris international global uk us',
  },
  {
    code: 'ko',
    name: 'Korean',
    nativeName: '한국어',
    region: 'Korea (KO)',
    keywords: 'ko kr korea korean hangul hangeul selatan',
  },
  {
    code: 'ja',
    name: 'Japanese',
    nativeName: '日本語',
    region: 'Japan (JA)',
    keywords: 'ja jp japan japanese jepang nihongo',
  },
  {
    code: 'zh-CN',
    name: 'Chinese (Simplified)',
    nativeName: '简体中文',
    region: 'China (ZH)',
    keywords: 'zh cn china chinese mandarin cina tiongkok',
  },
  {
    code: 'zh-TW',
    name: 'Chinese (Traditional)',
    nativeName: '繁體中文',
    region: 'Taiwan / HK (ZH-TW)',
    keywords: 'zh tw taiwan hongkong chinese tradisional',
  },
  {
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    region: 'Spain & LatAm (ES)',
    keywords: 'es spanish spanyol espanol spain mexico',
  },
  {
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    region: 'France (FR)',
    keywords: 'fr french prancis perancis francais',
  },
  {
    code: 'de',
    name: 'German',
    nativeName: 'Deutsch',
    region: 'Germany (DE)',
    keywords: 'de german jerman deutsch',
  },
  {
    code: 'pt',
    name: 'Portuguese',
    nativeName: 'Português',
    region: 'Brazil & Portugal (PT)',
    keywords: 'pt portuguese portugis brazil portugal',
  },
  {
    code: 'ru',
    name: 'Russian',
    nativeName: 'Русский',
    region: 'Russia (RU)',
    keywords: 'ru russian rusia',
  },
  {
    code: 'ar',
    name: 'Arabic',
    nativeName: 'العربية',
    region: 'Middle East (AR)',
    keywords: 'ar arabic arab timur tengah',
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    region: 'India (HI)',
    keywords: 'hi hindi india',
  },
  {
    code: 'th',
    name: 'Thai',
    nativeName: 'ไทย',
    region: 'Thailand (TH)',
    keywords: 'th thai thailand',
  },
  {
    code: 'vi',
    name: 'Vietnamese',
    nativeName: 'Tiếng Việt',
    region: 'Vietnam (VI)',
    keywords: 'vi vietnam vietnamese',
  },
  {
    code: 'ms',
    name: 'Malay',
    nativeName: 'Bahasa Melayu',
    region: 'Malaysia (MS)',
    keywords: 'ms malay melayu malaysia',
  },
  {
    code: 'tl',
    name: 'Filipino',
    nativeName: 'Filipino',
    region: 'Philippines (TL)',
    keywords: 'tl filipino tagalog filipina',
  },
  {
    code: 'it',
    name: 'Italian',
    nativeName: 'Italiano',
    region: 'Italy (IT)',
    keywords: 'it italian italia',
  },
  {
    code: 'nl',
    name: 'Dutch',
    nativeName: 'Nederlands',
    region: 'Netherlands (NL)',
    keywords: 'nl dutch belanda nederlands',
  },
  {
    code: 'tr',
    name: 'Turkish',
    nativeName: 'Türkçe',
    region: 'Turkey (TR)',
    keywords: 'tr turkish turki',
  },
  {
    code: 'pl',
    name: 'Polish',
    nativeName: 'Polski',
    region: 'Poland (PL)',
    keywords: 'pl polish polandia',
  },
  {
    code: 'sv',
    name: 'Swedish',
    nativeName: 'Svenska',
    region: 'Sweden (SV)',
    keywords: 'sv swedish swedia',
  },
]

const GLOBAL_LANG_STORAGE_KEY = 'nephthya_global_lang'

declare global {
  interface Window {
    googleTranslateElementInit?: () => void
    google?: {
      translate?: {
        TranslateElement: new (
          options: { pageLanguage: string; autoDisplay?: boolean; includedLanguages?: string },
          elementId: string
        ) => unknown
      }
    }
  }
}

function setGoogTransCookie(value: string) {
  const expires = value ? '' : '; expires=Thu, 01 Jan 1970 00:00:00 GMT'
  document.cookie = `googtrans=${value}${expires}; path=/`
  const host = window.location.hostname
  if (host && host.includes('.')) {
    document.cookie = `googtrans=${value}${expires}; path=/; domain=.${host}`
  }
}

function ensureGoogleTranslateWidget(targetCode: string) {
  let hostEl = document.getElementById('google_translate_element')
  if (!hostEl) {
    hostEl = document.createElement('div')
    hostEl.id = 'google_translate_element'
    hostEl.style.display = 'none'
    document.body.appendChild(hostEl)
  }

  const triggerSelect = () => {
    const combo = document.querySelector<HTMLSelectElement>('.goog-te-combo')
    if (combo) {
      combo.value = targetCode
      combo.dispatchEvent(new Event('change'))
      return true
    }
    return false
  }

  if (triggerSelect()) return

  window.googleTranslateElementInit = () => {
    if (window.google?.translate?.TranslateElement) {
      new window.google.translate.TranslateElement(
        {
          pageLanguage: 'en',
          autoDisplay: false,
          includedLanguages: GLOBAL_LANGUAGES.map((l) => l.code).join(','),
        },
        'google_translate_element'
      )
      window.setTimeout(() => {
        triggerSelect()
      }, 450)
    }
  }

  if (!document.getElementById('google-translate-script')) {
    const script = document.createElement('script')
    script.id = 'google-translate-script'
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit'
    script.async = true
    document.head.appendChild(script)
  }
}

interface GlobalLanguagePickerProps {
  isBright: boolean
  id?: string
}

/**
 * Unified Global Language Picker (Globe Icon):
 * - Accessible across Cover, Dashboard, and all Tour Stations (Pos 00 – Pos 07).
 * - Features a live search input, Recommended languages (Bahasa Indonesia & English),
 *   and a full scrollable list of 20+ global languages with live page translation.
 * - Vivid interactive hover color change on each option before clicking.
 */
export function GlobalLanguagePicker({ isBright, id = 'global-lang-btn' }: GlobalLanguagePickerProps) {
  const phase = useAppStore((s) => s.phase)
  const lang = useAppStore((s) => s.lang)
  const toggleLang = useAppStore((s) => s.toggleLang)

  const [open, setOpen] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [hoveredLang, setHoveredLang] = useState<string | null>(null)
  const [selectedCode, setSelectedCode] = useState<string>(() => {
    try {
      return window.localStorage.getItem(GLOBAL_LANG_STORAGE_KEY) || lang
    } catch {
      return lang
    }
  })
  const [query, setQuery] = useState('')
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (selectedCode === 'id' || selectedCode === 'en') {
      setSelectedCode(lang)
    }
  }, [lang, selectedCode])

  useEffect(() => {
    setOpen(false)
    setHovered(false)
    setHoveredLang(null)
    setQuery('')
  }, [phase])

  useEffect(() => {
    if (!open) {
      setHoveredLang(null)
      return
    }
    const onPointerDownOutside = (e: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDownOutside, true)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDownOutside, true)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return GLOBAL_LANGUAGES
    return GLOBAL_LANGUAGES.filter(
      (item) =>
        item.nativeName.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.keywords.includes(q)
    )
  }, [query])

  const recommendedItems = useMemo(() => filtered.filter((l) => l.recommended), [filtered])
  const globalItems = useMemo(() => filtered.filter((l) => !l.recommended), [filtered])

  const selectLanguage = (code: string) => {
    const wasForeignTranslated = selectedCode !== 'id' && selectedCode !== 'en'
    setSelectedCode(code)
    try {
      window.localStorage.setItem(GLOBAL_LANG_STORAGE_KEY, code)
    } catch {
      // ignore storage errors
    }

    if (code === 'id' || code === 'en') {
      setGoogTransCookie('')
      if (lang !== code) {
        toggleLang()
      }
      if (wasForeignTranslated) {
        window.location.reload()
      }
    } else {
      // Base page in English for best translation accuracy, then apply Google Translate
      if (lang !== 'en') {
        toggleLang()
      }
      setGoogTransCookie(`/en/${code}`)
      ensureGoogleTranslateWidget(code)
    }

    setOpen(false)
    setHoveredLang(null)
    setQuery('')
  }

  const renderLanguageRow = (item: GlobalLanguageOption) => {
    const active = selectedCode === item.code
    const isItemHovered = hoveredLang === item.code
    return (
      <button
        key={item.code}
        type="button"
        onClick={() => selectLanguage(item.code)}
        onMouseEnter={() => setHoveredLang(item.code)}
        onMouseLeave={() => setHoveredLang((prev) => (prev === item.code ? null : prev))}
        className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-left transition-all duration-200"
        style={{
          background: isItemHovered
            ? isBright
              ? 'linear-gradient(135deg, rgba(246, 200, 76, 0.44), rgba(245, 158, 66, 0.34))'
              : 'linear-gradient(135deg, rgba(92, 238, 255, 0.30), rgba(255, 77, 154, 0.24))'
            : active
              ? isBright
                ? 'rgba(184, 131, 20, 0.16)'
                : 'rgba(92, 238, 255, 0.16)'
              : 'transparent',
          border: isItemHovered
            ? isBright
              ? '1px solid rgba(184, 131, 20, 0.65)'
              : '1px solid rgba(92, 238, 255, 0.72)'
            : '1px solid transparent',
          color: isItemHovered
            ? isBright
              ? '#7A4A03'
              : '#8CF4FF'
            : isBright
              ? '#2A1C13'
              : '#F8FAFF',
          transform: isItemHovered ? 'translateX(2px)' : 'translateX(0px)',
        }}
      >
        <div>
          <p className="text-xs font-semibold leading-tight">{item.nativeName}</p>
          <p className="text-[10px] opacity-75 mt-0.5">{item.region}</p>
        </div>
        {active && (
          <Check
            className="h-4 w-4 shrink-0"
            style={{ color: isBright ? '#9A6B12' : '#5CEEFF' }}
          />
        )}
      </button>
    )
  }

  return (
    <div
      ref={wrapperRef}
      className="relative"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        id={id}
        type="button"
        onClick={() => {
          setHovered(false)
          setOpen((v) => !v)
        }}
        aria-label={lang === 'id' ? 'Pilih Bahasa Global' : 'Global Language Selector'}
        aria-expanded={open}
        className="editorial-cta text-xs"
        style={{ color: isBright ? '#2A1C13' : '#F8FAFF' }}
      >
        <Globe className="h-4 w-4" />
      </button>

      {hovered && !open && (
        <div
          role="tooltip"
          className="pointer-events-none absolute right-0 mt-2.5 w-56 rounded-xl px-4 py-3 shadow-2xl backdrop-blur-md"
          style={{
            background: isBright
              ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.94))'
              : 'linear-gradient(145deg, rgba(16, 20, 38, 0.96), rgba(10, 12, 24, 0.94))',
            border: isBright
              ? '1px solid rgba(184, 131, 20, 0.42)'
              : '1px solid rgba(92, 238, 255, 0.36)',
            color: isBright ? '#2A1C13' : '#F8FAFF',
          }}
        >
          <p
            className="font-display text-[10px] font-bold tracking-[0.2em] uppercase"
            style={{ color: isBright ? '#9A6B12' : '#5CEEFF' }}
          >
            {lang === 'id' ? 'Bahasa Global' : 'Global Language'}
          </p>
          <p
            className="mt-1 text-[11px] leading-relaxed"
            style={{ color: isBright ? '#4E3624' : '#CFD7EC' }}
          >
            {lang === 'id'
              ? 'Klik ikon bola bumi untuk mencari & memilih 20+ bahasa dunia.'
              : 'Click the globe icon to search & choose from 20+ global languages.'}
          </p>
        </div>
      )}

      {open && (
        <div
          data-lenis-prevent
          onWheel={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          className="absolute right-0 mt-2.5 w-72 rounded-xl p-3.5 shadow-2xl backdrop-blur-md space-y-2.5 z-50"
          style={{
            background: isBright
              ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.98), rgba(252, 236, 198, 0.96))'
              : 'linear-gradient(145deg, rgba(16, 20, 38, 0.98), rgba(10, 12, 24, 0.96))',
            border: isBright
              ? '1px solid rgba(184, 131, 20, 0.45)'
              : '1px solid rgba(92, 238, 255, 0.42)',
            color: isBright ? '#2A1C13' : '#F8FAFF',
          }}
        >
          {/* Search Input */}
          <div
            className="flex items-center gap-2 rounded-lg px-2.5 py-1.5"
            style={{
              background: isBright ? 'rgba(184, 131, 20, 0.1)' : 'rgba(92, 238, 255, 0.1)',
              border: isBright
                ? '1px solid rgba(184, 131, 20, 0.25)'
                : '1px solid rgba(92, 238, 255, 0.22)',
            }}
          >
            <Search className="h-3.5 w-3.5 opacity-70 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === 'id' ? 'Cari bahasa (Korea, Jepang, Arab...)' : 'Search language (Korean, Japanese...)'
              }
              className="w-full bg-transparent text-xs outline-none placeholder:opacity-60"
            />
          </div>

          {/* Scrollable Language List (strictly isolated from Lenis / page scroll) */}
          <div
            data-lenis-prevent
            onWheel={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            className="max-h-64 overflow-y-auto overscroll-contain pr-1 space-y-2.5"
          >
            {filtered.length === 0 ? (
              <p className="text-[11px] opacity-70 px-2 py-2 text-center">
                {lang === 'id' ? 'Bahasa tidak ditemukan.' : 'No matching language.'}
              </p>
            ) : (
              <>
                {recommendedItems.length > 0 && (
                  <div className="space-y-1">
                    <div
                      className="flex items-center gap-1.5 text-[9.5px] font-bold tracking-[0.2em] uppercase px-1"
                      style={{ color: isBright ? '#9A6B12' : '#5CEEFF' }}
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>{lang === 'id' ? 'Rekomendasi Bahasa' : 'Recommended'}</span>
                    </div>
                    <div className="space-y-1">{recommendedItems.map(renderLanguageRow)}</div>
                  </div>
                )}

                {globalItems.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <div
                      className="flex items-center gap-1.5 text-[9.5px] font-bold tracking-[0.2em] uppercase px-1"
                      style={{ color: isBright ? '#9A6B12' : '#5CEEFF' }}
                    >
                      <Globe className="h-3 w-3" />
                      <span>{lang === 'id' ? 'Bahasa Global Lainnya' : 'All Global Languages'}</span>
                    </div>
                    <div className="space-y-1">{globalItems.map(renderLanguageRow)}</div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
