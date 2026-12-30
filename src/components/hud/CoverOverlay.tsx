import { ArrowRight, Compass } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

export function CoverOverlay() {
  const phase = useAppStore((s) => s.phase)
  const lang = useAppStore((s) => s.lang)
  const toggleLang = useAppStore((s) => s.toggleLang)
  const setPhase = useAppStore((s) => s.setPhase)
  const biodata = useAppStore((s) => s.data.biodata)

  if (phase !== 'COVER_360') return null

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10 select-none">
      {/* Top Bar: Minimalist Brand & Language Switch */}
      <div className="flex items-center justify-between">
        <div>
          <p className="borderless-eyebrow text-[#F6D365]">NEPHTHYA ANYA CH. [ UVER ID ]</p>
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#9E93B8] mt-0.5">
            {lang === 'id' ? 'BERANDA SPASIAL 360°' : '360° SPATIAL ENTRANCE'}
          </p>
        </div>

        <button
          type="button"
          onClick={toggleLang}
          className="pointer-events-auto editorial-cta text-xs text-[#F4F0FA]"
        >
          {lang.toUpperCase()}
        </button>
      </div>

      {/* Left-Side Borderless Identity & CTA to Dashboard Portal */}
      <div className="max-w-md space-y-5 my-auto">
        <p className="borderless-eyebrow text-[#00F0FF]">
          UVER ID · 3RD GENERATION · ☀️☥
        </p>

        <h1 className="borderless-heading text-4xl sm:text-5xl font-bold text-[#F4F0FA]">
          Nephthya
          <br />
          Anya
        </h1>

        <div className="hairline-rule w-48" />

        <p className="borderless-body text-sm sm:text-[15px] text-[#E8E2F4]">
          {biodata?.intro.summary[lang] ??
            "Twilight's Shroud of The Endless Sky — Nephthya Anya, UVER ID 3rd Generation VTuber."}
        </p>

        <div className="flex items-center gap-7 pt-1">
          {(biodata?.stats ?? []).map((st) => (
            <div key={st.key}>
              <div className="borderless-eyebrow text-[10px] text-[#F6D365]">{st.label[lang]}</div>
              <div className="font-display text-base font-semibold text-[#F4F0FA] mt-0.5">
                {st.value[lang]}
              </div>
            </div>
          ))}
        </div>

        <div className="pt-3">
          <button
            id="enter-dashboard-btn"
            type="button"
            onClick={() => setPhase('DASHBOARD_PORTAL')}
            className="pointer-events-auto editorial-cta text-sm text-[#F6D365]"
          >
            <span>
              {lang === 'id' ? 'Masuk ke Portal Dual-Realm' : 'Enter Dual-Realm Portal'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bottom 360° Free-Look Guide */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#B9AFCE]">
        <div className="inline-flex items-center gap-2 tracking-[0.18em] uppercase">
          <Compass className="h-4 w-4 text-[#00F0FF]" />
          <span>
            {lang === 'id'
              ? 'Seret layar 360° untuk melihat 20 foto kasual · Klik foto untuk Lightbox 2K'
              : 'Drag 360° to explore 20 casual CGI frames · Click any frame for 2K Lightbox'}
          </span>
        </div>
        <span className="tracking-[0.22em] uppercase text-[#F6D365]/80">FASE 01 / 02</span>
      </div>
    </div>
  )
}
