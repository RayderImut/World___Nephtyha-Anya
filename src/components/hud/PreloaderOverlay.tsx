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

  const isNightPhase = loadProgress >= 52

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-between py-12 px-6 select-none">
      <div className="text-center space-y-1.5">
        <p
          className="borderless-eyebrow transition-colors duration-700"
          style={{ color: isNightPhase ? '#9ED4FF' : '#355A8A' }}
        >
          UVER ID · 3RD GENERATION · ☀️☥
        </p>
        <h1
          className="borderless-heading text-xl sm:text-2xl font-bold transition-colors duration-700"
          style={{ color: isNightPhase ? '#EFF6FF' : '#1B2E4B' }}
        >
          Nephthya Anya
        </h1>
      </div>

      <div className="w-full max-w-md text-center space-y-3">
        <p
          className="borderless-eyebrow text-[11px] transition-colors duration-700"
          style={{ color: isNightPhase ? '#8CD6FF' : '#2C598E' }}
        >
          {stageLabel}
        </p>
        <div
          className="font-display text-4xl sm:text-5xl font-bold tracking-[0.18em] transition-colors duration-700"
          style={{ color: isNightPhase ? '#F4F9FF' : '#1B2E4B' }}
        >
          {String(loadProgress).padStart(2, '0')}%
        </div>
        <div
          className="mx-auto h-[2.5px] w-56 overflow-hidden rounded-full transition-colors duration-700"
          style={{ background: isNightPhase ? 'rgba(226, 241, 255, 0.2)' : 'rgba(27, 46, 75, 0.14)' }}
        >
          <div
            className="h-full transition-all duration-200"
            style={{
              width: `${loadProgress}%`,
              background: isNightPhase
                ? 'linear-gradient(90deg, #7CC4FF, #E0F2FE, #67E8F9)'
                : 'linear-gradient(90deg, #60A5FA, #93C5FD, #E0F2FE)',
            }}
          />
        </div>
        <p
          className="borderless-serif italic text-sm sm:text-base min-h-[24px] transition-colors duration-700"
          style={{ color: isNightPhase ? '#C8DDF7' : '#324B6E' }}
        >
          {LORE_SNIPPETS[lang][snippetIdx]}
        </p>
      </div>
    </div>
  )
}
