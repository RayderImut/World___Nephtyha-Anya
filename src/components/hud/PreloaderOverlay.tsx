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

    // Watchdog failsafe: guarantees loading never gets stuck at 00% even if WebGL is slow to boot
    const watchdog = window.setTimeout(() => {
      const st = useAppStore.getState()
      if (st.phase === 'PRELOADER') {
        st.setLoadProgress(100)
        st.setPhase('COVER_360')
      }
    }, 4200)

    return () => {
      window.clearInterval(timer)
      window.clearTimeout(watchdog)
    }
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
        <p className="borderless-eyebrow text-[#A85B0A]">UVER ID · 3RD GENERATION · ☀️☥</p>
        <h1 className="borderless-heading text-xl sm:text-2xl font-bold text-[#2A1C13]">
          Nephthya Anya
        </h1>
      </div>

      <div className="w-full max-w-md text-center space-y-3">
        <p className="borderless-eyebrow text-[11px] text-[#C9640E]">{stageLabel}</p>
        <div className="font-display text-4xl sm:text-5xl font-bold tracking-[0.18em] text-[#2A1C13]">
          {String(loadProgress).padStart(2, '0')}%
        </div>
        <div className="mx-auto h-[2px] w-56 bg-[#2A1C13]/15 overflow-hidden rounded-full">
          <div
            className="h-full transition-all duration-150"
            style={{
              width: `${loadProgress}%`,
              background: 'linear-gradient(90deg, #FFFDF7, #F6C84C, #F27D24)',
            }}
          />
        </div>
        <p className="borderless-serif italic text-sm sm:text-base text-[#5C3A16] min-h-[24px]">
          {LORE_SNIPPETS[lang][snippetIdx]}
        </p>
      </div>
    </div>
  )
}
