import { useEffect } from 'react'
import { ArrowLeft, Crown, Dumbbell, ExternalLink, Gamepad2, Plane, Sparkles } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

interface ShowcaseSite {
  id: string
  name: string
  tag: { en: string; id: string }
  description: { en: string; id: string }
  url: string | null
  statusLabel?: { en: string; id: string }
  accent: string
  gradient: string
  icon: 'gym' | 'chess' | 'anya' | 'joyride'
}

const RAYDER_SITES: ShowcaseSite[] = [
  {
    id: 'gymcalc',
    name: 'GymCalc',
    tag: { en: 'Fitness & Health Web App', id: 'Aplikasi Web Kebugaran' },
    description: {
      en: 'Interactive fitness & health calculator to track calories, BMI, body metrics, and daily workout targets cleanly.',
      id: 'Kalkulator kebugaran & kesehatan interaktif untuk menghitung kalori, BMI, metrik tubuh, dan target latihan harian.',
    },
    url: 'https://rayderimut.github.io/GymCalc/',
    accent: '#34D399',
    gradient: 'linear-gradient(135deg, #0F2E28 0%, #165B4B 52%, #34D399 100%)',
    icon: 'gym',
  },
  {
    id: 'webchess',
    name: 'WebChess',
    tag: { en: 'Interactive Board Game', id: 'Game Catur Interaktif' },
    description: {
      en: 'Browser-based strategic chess experience with clean board visuals, smooth piece movement, and instant play.',
      id: 'Permainan catur strategi berbasis web dengan papan visual bersih, pergerakan bidak halus, dan langsung dimainkan.',
    },
    url: 'https://rayderimut.github.io/Web_Chess/',
    accent: '#60A5FA',
    gradient: 'linear-gradient(135deg, #0F172A 0%, #1E3A5F 52%, #60A5FA 100%)',
    icon: 'chess',
  },
  {
    id: 'nephthya-first',
    name: 'Nephthya Anya First',
    tag: { en: 'Interactive 3D VTuber Web', id: 'Web 3D Interaktif VTuber' },
    description: {
      en: 'The original Nephthya Anya (UVER ID 3rd Gen) interactive 3D landing showcase that inspired this Dual-Realm Spatial World.',
      id: 'Website 3D interaktif edisi pertama untuk Nephthya Anya (UVER ID Gen 3) yang menjadi inspirasi dunia 3D spasial ini.',
    },
    url: 'https://rayderimut.github.io/Nephthya-Anya_first/',
    accent: '#F6D365',
    gradient: 'linear-gradient(135deg, #3A2510 0%, #9A6B12 52%, #F6D365 100%)',
    icon: 'anya',
  },
  {
    id: 'joyride',
    name: 'JoyRide',
    tag: { en: 'Skydive Interactive Prototype', id: 'Prototipe Skydive Interaktif' },
    description: {
      en: 'Dynamic aerial skydive prototype crafted with smooth sky-horizon motion and responsive foreground controls.',
      id: 'Prototipe pengalaman skydive dinamis dengan visual langit lapang dan kontrol latar depan yang responsif.',
    },
    url: 'https://rayderimut.github.io/joyride/',
    statusLabel: { en: 'Prototype Preview', id: 'Pratinjau Prototipe' },
    accent: '#F472B6',
    gradient: 'linear-gradient(135deg, #2B103A 0%, #7E2268 52%, #F472B6 100%)',
    icon: 'joyride',
  },
]

function SitePreviewArtwork({ site }: { site: ShowcaseSite }) {
  const hasLivePages = !site.statusLabel && Boolean(site.url)

  return (
    <div
      className="relative aspect-[16/10] w-full overflow-hidden rounded-xl"
      style={{ background: site.gradient }}
    >
      {/* Decorative Geometric Spatial Grid Overlay (instant backdrop while iframe loads or for prototype) */}
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(circle at 25% 25%, rgba(255,255,255,0.45) 0%, transparent 55%), linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 24px 24px, 24px 24px',
        }}
      />

      {/* Live Scaled Website Preview for Live GitHub Pages Projects */}
      {hasLivePages && site.url && (
        <div className="pointer-events-none absolute inset-0 top-[26px] overflow-hidden bg-black/20">
          <iframe
            src={site.url}
            title={`${site.name} live preview`}
            loading="lazy"
            sandbox="allow-scripts allow-same-origin"
            className="h-[800px] w-[1280px] origin-top-left border-0 opacity-95"
            style={{ transform: 'scale(0.24)' }}
          />
        </div>
      )}

      {/* Mock Browser Header Bar */}
      <div className="relative z-10 flex items-center justify-between px-3 py-1.5 bg-black/35 backdrop-blur-sm">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-white/65" />
          <span className="h-2 w-2 rounded-full bg-white/45" />
          <span className="h-2 w-2 rounded-full bg-white/30" />
        </div>
        <span className="text-[9px] font-semibold tracking-[0.2em] uppercase text-white/90">
          {site.name}
        </span>
      </div>

      {/* Center Emblem for Prototype Card (when no live Pages yet) */}
      {!hasLivePages && (
        <div className="relative z-10 flex h-[calc(100%-26px)] flex-col items-center justify-center gap-2 px-4 text-center">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-2xl shadow-lg transition-transform duration-300 group-hover:scale-110"
            style={{
              background: 'rgba(255, 255, 255, 0.16)',
              border: '1px solid rgba(255, 255, 255, 0.35)',
              color: '#FFFFFF',
            }}
          >
            {site.icon === 'gym' && <Dumbbell className="h-6 w-6" />}
            {site.icon === 'chess' && <Crown className="h-6 w-6" />}
            {site.icon === 'anya' && <Sparkles className="h-6 w-6" />}
            {site.icon === 'joyride' && <Plane className="h-6 w-6" />}
          </div>
          <p className="font-display text-sm font-bold tracking-[0.18em] uppercase text-white drop-shadow">
            {site.name}
          </p>
          {site.statusLabel && (
            <span className="rounded-full bg-black/35 px-2.5 py-0.5 text-[9px] font-semibold tracking-[0.16em] uppercase text-white/90">
              {site.statusLabel.id}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * Dedicated Showcase Dashboard for Rayder Imut's 4 Web Projects:
 * GymCalc, WebChess, Nephthya Anya First, and JoyRide.
 * Opens directly from Pos 07 Credits without exposing the personal GitHub profile.
 */
export function RayderPortfolioModal() {
  const isOpen = useAppStore((s) => s.isPortfolioOpen)
  const setPortfolioOpen = useAppStore((s) => s.setPortfolioOpen)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPortfolioOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, setPortfolioOpen])

  if (!isOpen) return null

  const isDivine = activeRealm === 'divine'

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rayder Imut — Web Showcase Dashboard"
      className="fixed inset-0 z-50 flex flex-col justify-center overflow-y-auto p-5 sm:p-10 select-none backdrop-blur-xl transition-colors"
      style={{
        background: isDivine
          ? 'radial-gradient(circle at 20% 20%, rgba(255, 248, 232, 0.96), rgba(226, 240, 252, 0.94) 55%, rgba(246, 224, 186, 0.95))'
          : 'radial-gradient(circle at 20% 20%, rgba(20, 34, 66, 0.96), rgba(12, 16, 32, 0.97) 60%, rgba(8, 10, 22, 0.98))',
      }}
      onClick={() => setPortfolioOpen(false)}
    >
      <div
        className="mx-auto w-full max-w-6xl space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="borderless-eyebrow flex items-center gap-2">
              <Gamepad2 className="h-3.5 w-3.5" />
              <span>RAYDER IMUT · WEB SHOWCASE DASHBOARD</span>
            </p>
            <h2 className="borderless-heading text-2xl sm:text-4xl font-bold">
              {lang === 'id' ? 'Koleksi Website Karya Rayder Imut' : "Rayder Imut's Live Web Collection"}
            </h2>
            <p className="borderless-body text-xs sm:text-sm max-w-2xl">
              {lang === 'id'
                ? 'Pilih salah satu dari empat website di bawah ini untuk langsung mengunjungi tampilan live-nya.'
                : 'Choose any of the four websites below to visit its live web experience directly.'}
            </p>
          </div>

          <button
            id="close-rayder-portfolio-btn"
            type="button"
            onClick={() => setPortfolioOpen(false)}
            className="editorial-cta text-xs"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{lang === 'id' ? 'Kembali ke Pos 07' : 'Back to Pos 07'}</span>
          </button>
        </div>

        <div className="hairline-rule w-full" />

        {/* 4 Websites Lined Up Horizontally: Preview Image on Top + Explanation Below */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {RAYDER_SITES.map((site) => (
            <article
              key={site.id}
              className="group flex flex-col justify-between rounded-2xl p-4 transition-all duration-300 hover:-translate-y-1.5"
              style={{
                background: isDivine
                  ? 'linear-gradient(155deg, rgba(255, 252, 244, 0.86), rgba(226, 240, 252, 0.72))'
                  : 'linear-gradient(155deg, rgba(22, 32, 58, 0.84), rgba(14, 20, 38, 0.88))',
                border: isDivine
                  ? '1px solid rgba(184, 131, 20, 0.25)'
                  : '1px solid rgba(92, 238, 255, 0.24)',
                boxShadow: isDivine
                  ? '0 16px 36px -14px rgba(122, 82, 11, 0.18)'
                  : '0 18px 42px -14px rgba(0, 0, 0, 0.55)',
              }}
            >
              <div className="space-y-3.5">
                {/* Preview Image on Top */}
                <SitePreviewArtwork site={site} />

                {/* Explanation Below */}
                <div className="space-y-1.5">
                  <p className="borderless-eyebrow text-[9.5px]">{site.tag[lang]}</p>
                  <h3 className="borderless-heading text-lg font-bold">{site.name}</h3>
                  <p className="borderless-body text-xs leading-relaxed">
                    {site.description[lang]}
                  </p>
                </div>
              </div>

              <div className="pt-4 mt-3 border-t border-current/10">
                {site.url && (
                  <a
                    href={site.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="editorial-cta text-[11px] w-full justify-between"
                  >
                    <span>{lang === 'id' ? 'Kunjungi Website' : 'Visit Website'}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}
