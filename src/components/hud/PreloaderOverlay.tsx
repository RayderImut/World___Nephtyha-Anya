import { useEffect, useState } from 'react'
import { useAppStore } from '../../store/useAppStore'

const LORE_SNIPPETS = {
  id: [
    'Memanggil Roh Dewi Mesir Nephthys ke dalam dunia spasial...',
    'Menyelaraskan dua alam: Fajar Emas Divine & Gerhana Obsidian Twilight...',
    'Menyiapkan 20 ruang galeri 360° dan konstelasi UVER ID Generasi ke-3...',
  ],
  en: [
    'Summoning the Spirit of Egyptian Goddess Nephthys into spatial reality...',
    'Aligning the Dual Realms: Golden Dawn Divine & Obsidian Eclipse Twilight...',
    'Preparing the 20-piece 360° casual gallery & UVER ID 3rd Gen constellation...',
  ],
}

export function PreloaderOverlay() {
  const phase = useAppStore((s) => s.phase)
  const loadProgress = useAppStore((s) => s.loadProgress)
  const lang = useAppStore((s) => s.lang)
  const [snippetIdx, setSnippetIdx] = useState(0)

  useEffect(() => {
    if (phase !== 'PRELOADER') return
    const timer = window.setInterval(() => {
      setSnippetIdx((prev) => (prev + 1) % 3)
    }, 1400)
    return () => window.clearInterval(timer)
  }, [phase])

  if (phase !== 'PRELOADER') return null

  const stageLabel =
    loadProgress < 35
      ? 'I · AWAKENING'
      : loadProgress < 75
        ? 'II · ALIGNMENT'
        : 'III · RESONANCE'

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-between py-12 px-6 select-none">
      <div className="text-center space-y-1.5">
        <p className="borderless-eyebrow text-[#F6D365]">UVER ID · 3RD GENERATION · ☀️☥</p>
        <h1 className="borderless-heading text-xl sm:text-2xl font-bold text-[#F4F0FA]">
          Nephthya Anya
        </h1>
      </div>

      <div className="w-full max-w-md text-center space-y-3">
        <p className="borderless-eyebrow text-[11px] text-[#00F0FF]">{stageLabel}</p>
        <div className="font-display text-4xl sm:text-5xl font-semibold tracking-[0.18em] text-[#F4F0FA]">
          {String(loadProgress).padStart(2, '0')}%
        </div>
        <div className="mx-auto h-[1px] w-56 bg-white/15 overflow-hidden">
          <div
            className="h-full transition-all duration-150"
            style={{
              width: `${loadProgress}%`,
              background: 'linear-gradient(90deg, #F6D365, #00F0FF, #FF2A85)',
            }}
          />
        </div>
        <p className="borderless-serif italic text-sm sm:text-base text-[#C8BFE0] min-h-[24px]">
          {LORE_SNIPPETS[lang][snippetIdx]}
        </p>
      </div>
    </div>
  )
}
