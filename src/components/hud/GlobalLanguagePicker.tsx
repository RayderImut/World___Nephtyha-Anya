import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Globe, Search, Sparkles } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import type { LangMode } from '../../types/data'

interface LanguageOption {
  code: LangMode
  name: string
  nativeName: string
  region: string
  recommended: boolean
  keywords: string
}

const LANGUAGES: LanguageOption[] = [
  {
    code: 'id',
    name: 'Indonesian',
    nativeName: 'Bahasa Indonesia',
    region: 'Indonesia (ID)',
    recommended: true,
    keywords: 'id indo indonesia bahasa',
  },
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    region: 'International (EN)',
    recommended: true,
    keywords: 'en eng english inggris international global',
  },
]

interface GlobalLanguagePickerProps {
  isBright: boolean
  id?: string
}

/**
 * Unified Global Language Picker (Globe Icon):
 * - Accessible across Cover, Dashboard, and all Tour Stations (Pos 00 – Pos 07).
 * - Features a live search input and highlighted Recommended languages (Bahasa Indonesia & English).
 * - Automatically closes on click-outside, Escape, or phase transition.
 */
export function GlobalLanguagePicker({ isBright, id = 'global-lang-btn' }: GlobalLanguagePickerProps) {
  const phase = useAppStore((s) => s.phase)
  const lang = useAppStore((s) => s.lang)
  const toggleLang = useAppStore((s) => s.toggleLang)

  const [open, setOpen] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [query, setQuery] = useState('')
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setOpen(false)
    setHovered(false)
    setQuery('')
  }, [phase])

  useEffect(() => {
    if (!open) return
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
    if (!q) return LANGUAGES
    return LANGUAGES.filter(
      (item) =>
        item.nativeName.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.keywords.includes(q)
    )
  }, [query])

  const selectLanguage = (code: LangMode) => {
    if (lang !== code) {
      toggleLang()
    }
    setOpen(false)
    setQuery('')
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
              ? 'Klik ikon bola bumi untuk mencari & memilih bahasa website.'
              : 'Click the globe icon to search & choose the website language.'}
          </p>
        </div>
      )}

      {open && (
        <div
          className="absolute right-0 mt-2.5 w-64 rounded-xl p-3.5 shadow-2xl backdrop-blur-md space-y-3 z-50"
          style={{
            background: isBright
              ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.97), rgba(252, 236, 198, 0.95))'
              : 'linear-gradient(145deg, rgba(16, 20, 38, 0.97), rgba(10, 12, 24, 0.95))',
            border: isBright
              ? '1px solid rgba(184, 131, 20, 0.45)'
              : '1px solid rgba(92, 238, 255, 0.4)',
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
              placeholder={lang === 'id' ? 'Cari bahasa...' : 'Search language...'}
              className="w-full bg-transparent text-xs outline-none placeholder:opacity-60"
            />
          </div>

          {/* Recommended Section Label */}
          <div
            className="flex items-center gap-1.5 text-[9.5px] font-bold tracking-[0.2em] uppercase"
            style={{ color: isBright ? '#9A6B12' : '#5CEEFF' }}
          >
            <Sparkles className="h-3 w-3" />
            <span>{lang === 'id' ? 'Rekomendasi Bahasa' : 'Recommended Languages'}</span>
          </div>

          {/* Language List */}
          <div className="space-y-1.5">
            {filtered.length === 0 ? (
              <p className="text-[11px] opacity-70 px-2 py-1">
                {lang === 'id' ? 'Bahasa tidak ditemukan.' : 'No matching language.'}
              </p>
            ) : (
              filtered.map((item) => {
                const active = lang === item.code
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => selectLanguage(item.code)}
                    className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-left transition-colors"
                    style={{
                      background: active
                        ? isBright
                          ? 'rgba(184, 131, 20, 0.2)'
                          : 'rgba(92, 238, 255, 0.2)'
                        : 'transparent',
                    }}
                  >
                    <div>
                      <p className="text-xs font-semibold leading-tight">{item.nativeName}</p>
                      <p className="text-[10px] opacity-70 mt-0.5">{item.region}</p>
                    </div>
                    {active && (
                      <Check
                        className="h-4 w-4 shrink-0"
                        style={{ color: isBright ? '#9A6B12' : '#5CEEFF' }}
                      />
                    )}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
