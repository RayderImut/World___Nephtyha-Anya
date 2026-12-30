import { ArrowDown, ArrowRight, DoorOpen, LogOut } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

/**
 * Pos04ChamberHUD — Two-Stage Overlay for Pos 04 Reflective Chamber:
 * - Stage A (`currentPos === 4 && !isInsidePos04`):
 *   Gate Dashboard explaining the 100+ exclusive artworks & chamber mechanics
 *   with "Masuk ke Ruangan" (Enter Chamber) and "Lewati ke Pos 05" (Skip to Pos 05).
 * - Stage B (`isInsidePos04 === true`):
 *   Minimalist floating interior controls ("Keluar" back to Gate / "Lanjut ke Pos 05").
 */
export function Pos04ChamberHUD() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const currentPos = useAppStore((s) => s.currentPos)
  const isInsidePos04 = useAppStore((s) => s.isInsidePos04)
  const enterPos04Chamber = useAppStore((s) => s.enterPos04Chamber)
  const exitPos04Chamber = useAppStore((s) => s.exitPos04Chamber)
  const jumpToPos = useAppStore((s) => s.jumpToPos)

  if (phase !== 'SPATIAL_TOUR') return null

  const isDivine = activeRealm === 'divine'

  // Stage B: Inside Pos 04 Infinite Looping Chamber
  if (isInsidePos04) {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-7 z-30 flex flex-col items-center gap-3 px-6 select-none">
        <p className="borderless-eyebrow text-[10px] text-center">
          {isDivine ? 'THE LOTUS REFLECTIVE CHAMBER · 100+ ARCHIVES' : 'THE OBSIDIAN REFLECTIVE CHAMBER · 100+ ARCHIVES'}
        </p>
        <p className="borderless-muted text-xs text-center max-w-xl">
          {lang === 'id'
            ? 'Hover baris untuk slow-mo · Klik gambar untuk Lightbox 2K · Gerakkan kursor di kolam air untuk riak refleksi'
            : 'Hover any row for slow-mo · Click any image for 2K Lightbox · Move or click water pool for ripples'}
        </p>
        <div className="pointer-events-auto flex items-center gap-8 pt-1">
          <button
            id="pos04-exit-btn"
            type="button"
            onClick={() => exitPos04Chamber(false)}
            className="editorial-cta text-xs"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{lang === 'id' ? 'Keluar ke Gerbang Pos 04' : 'Exit to Pos 04 Gate'}</span>
          </button>

          <button
            id="pos04-continue-pos05-btn"
            type="button"
            onClick={() => exitPos04Chamber(true)}
            className="editorial-cta text-xs"
          >
            <span>{lang === 'id' ? 'Lanjut ke Pos 05' : 'Continue to Pos 05'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    )
  }

  // Stage A: Pos 04 Gate Dashboard (camera paused outside archway)
  if (currentPos !== 4) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-6 select-none">
      <div className="max-w-2xl text-center space-y-5">
        <p className="borderless-eyebrow">
          POS 04 · {isDivine ? 'GERBANG THE LOTUS REFLECTIVE CHAMBER' : 'GERBANG THE OBSIDIAN REFLECTIVE CHAMBER'}
        </p>

        <h2 className="borderless-heading text-3xl sm:text-4xl font-bold">
          {isDivine ? 'The Lotus Reflective Chamber' : 'The Obsidian Reflective Chamber'}
        </h2>

        <div className="hairline-rule-center w-64 mx-auto" />

        <p className="borderless-body text-sm sm:text-[15px] leading-relaxed">
          {lang === 'id'
            ? 'Di balik gerbang ini terbentang ruang galeri imersif tanpa henti berisi 100+ koleksi visual eksklusif Nephthya Anya — mulai dari siluet Back-View, pose Glass-Press, kain sheer & jubah terkoyak melayang, hingga render widescreen 16:9.'
            : 'Beyond this archway lies an endless panoramic gallery housing 100+ exclusive visual artworks of Nephthya Anya — spanning Back-View silhouettes, Glass-Press poses, floating sheer & tattered drapes, and 16:9 widescreen renders.'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 text-left">
          <div>
            <p className="borderless-eyebrow text-[10px]">01 · 180° WALL</p>
            <p className="borderless-body text-xs mt-1">
              {lang === 'id'
                ? '6 baris dinding melengkung raksasa (84 slot unik) berputar berlawanan arah dengan Hover Slow-Mo.'
                : '6 massive 180° curved rows (84 unique slots) orbiting in alternating directions with Hover Slow-Mo.'}
            </p>
          </div>
          <div>
            <p className="borderless-eyebrow text-[10px]">02 · OVERHEAD STREAM</p>
            <p className="borderless-body text-xs mt-1">
              {lang === 'id'
                ? 'Aliran galeri horizontal datar di langit-langit (16+ slot) meluncur halus dari depan ke belakang.'
                : 'Flat horizontal overhead image stream (16+ slots) gliding continuously front-to-back above you.'}
            </p>
          </div>
          <div>
            <p className="borderless-eyebrow text-[10px]">03 · REFLECTIVE POOL</p>
            <p className="borderless-body text-xs mt-1">
              {lang === 'id'
                ? 'Kolam refleksi interaktif di bawah kaki dengan riak air dinamis & kelopak teratai / pantulan neon.'
                : 'Interactive reflective water pool beneath your feet with real-time ripples & lotus / neon reflections.'}
            </p>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-8 pt-4">
          <button
            id="pos04-enter-btn"
            type="button"
            onClick={enterPos04Chamber}
            className="editorial-cta text-sm"
          >
            <DoorOpen className="h-4 w-4" />
            <span>{lang === 'id' ? 'Masuk ke Ruangan' : 'Enter Chamber'}</span>
          </button>

          <button
            id="pos04-skip-btn"
            type="button"
            onClick={() => jumpToPos(5)}
            className="editorial-cta text-xs opacity-80 hover:opacity-100"
          >
            <span>{lang === 'id' ? 'Lewati ke Pos 05' : 'Skip to Pos 05'}</span>
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
