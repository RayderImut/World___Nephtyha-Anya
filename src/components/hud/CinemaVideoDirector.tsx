import { useEffect, useRef, useState } from 'react'
import { Clapperboard, Download, Play, Square, Video } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

/**
 * CinemaVideoDirector:
 * - Sleek bottom-left Video Camera icon button (`#cinema-video-btn`) next to AudioToggle.
 * - Hovering shows a concise interactive tooltip; clicking opens a 2-option Cinema Director menu:
 *   1) Autonomous Cinematic POV Showcase (camera flies itself with sweeping POV angles through the 3D world).
 *   2) Record & Download Video (.webm) using WebGL canvas.captureStream(60) + MediaRecorder.
 * - While active, displays a clean top-center REC / STOP pill with live elapsed timer.
 */
export function CinemaVideoDirector() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const cinemaModeActive = useAppStore((s) => s.cinemaModeActive)
  const cinemaRecording = useAppStore((s) => s.cinemaRecording)
  const startCinemaMode = useAppStore((s) => s.startCinemaMode)
  const stopCinemaMode = useAppStore((s) => s.stopCinemaMode)
  const showToast = useAppStore((s) => s.showToast)

  const [menuOpen, setMenuOpen] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [selectedRealm, setSelectedRealm] = useState<'divine' | 'twilight'>('divine')
  const [elapsedSec, setElapsedSec] = useState(0)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const isDivine = activeRealm === 'divine' || phase === 'COVER_360'

  // Close popover on outside click or Escape
  useEffect(() => {
    if (!menuOpen) return
    const onPointerDown = (e: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  // Stop Cinema Mode on Escape
  useEffect(() => {
    if (!cinemaModeActive) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') stopCinemaMode()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [cinemaModeActive, stopCinemaMode])

  // Elapsed timer while Cinema POV is running
  useEffect(() => {
    if (!cinemaModeActive) {
      setElapsedSec(0)
      return
    }
    const startMs = Date.now()
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startMs) / 1000))
    }, 500)
    return () => window.clearInterval(timer)
  }, [cinemaModeActive])

  // Manage live WebGL canvas MediaRecorder when cinemaRecording is enabled
  useEffect(() => {
    if (!cinemaModeActive || !cinemaRecording) {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop()
        } catch {
          // ignore
        }
      }
      return
    }

    const canvas = document.querySelector('canvas') as HTMLCanvasElement | null
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      showToast(
        lang === 'id'
          ? 'Browser tidak mendukung perekaman canvas otomatis — menjalankan preview POV saja.'
          : 'Canvas recording unsupported in this browser — running POV preview.'
      )
      return
    }

    try {
      const stream = canvas.captureStream(60)
      const mimeCandidates = [
        { mime: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
        { mime: 'video/mp4;codecs=avc1', ext: 'mp4' },
        { mime: 'video/mp4', ext: 'mp4' },
        { mime: 'video/webm;codecs=vp9', ext: 'webm' },
        { mime: 'video/webm;codecs=vp8', ext: 'webm' },
        { mime: 'video/webm', ext: 'webm' },
      ]
      const chosen = mimeCandidates.find((c) => MediaRecorder.isTypeSupported(c.mime))
      const mimeType = chosen?.mime ?? ''
      const fileExt = chosen?.ext ?? 'mp4'
      const recordedRealm = useAppStore.getState().activeRealm

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 })
        : new MediaRecorder(stream)

      chunksRef.current = []
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data)
      }
      recorder.onstop = () => {
        const chunks = chunksRef.current
        chunksRef.current = []
        if (chunks.length === 0) return
        const blob = new Blob(chunks, { type: mimeType || 'video/mp4' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `nephthya-anya-pov-${recordedRealm}-${Date.now()}.${fileExt}`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        window.setTimeout(() => URL.revokeObjectURL(url), 4000)
        const realmLabel = recordedRealm === 'divine' ? 'Divine' : 'Twilight'
        showToast(
          lang === 'id'
            ? `Video POV ${realmLabel} selesai direkam & otomatis diunduh (.${fileExt})!`
            : `${realmLabel} POV video recorded & downloaded (.${fileExt})!`
        )
      }

      recorderRef.current = recorder
      recorder.start(500)
    } catch {
      showToast(
        lang === 'id'
          ? 'Gagal memulai perekam video, menjalankan mode POV otomatis.'
          : 'Could not start video recorder — running Cinema POV preview.'
      )
    }

    return () => {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop()
        } catch {
          // ignore
        }
      }
    }
  }, [cinemaModeActive, cinemaRecording, lang, showToast])

  if (phase === 'PRELOADER') return null

  const formatTime = (s: number) => {
    const mm = String(Math.floor(s / 60)).padStart(2, '0')
    const ss = String(s % 60).padStart(2, '0')
    return `${mm}:${ss}`
  }

  return (
    <>
      {/* Active Cinema POV Floating Status & Stop Pill */}
      {cinemaModeActive && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 select-none">
          <div
            className="flex items-center gap-3 rounded-full px-4 py-2 shadow-2xl backdrop-blur-md"
            style={{
              background: isDivine
                ? 'linear-gradient(135deg, rgba(255, 250, 236, 0.94), rgba(252, 236, 198, 0.92))'
                : 'linear-gradient(135deg, rgba(14, 18, 36, 0.94), rgba(8, 12, 24, 0.92))',
              border: isDivine
                ? '1px solid rgba(184, 131, 20, 0.5)'
                : '1px solid rgba(92, 238, 255, 0.5)',
              color: isDivine ? '#2A1C13' : '#F8FAFF',
            }}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full animate-pulse ${
                cinemaRecording ? 'bg-red-500' : isDivine ? 'bg-amber-500' : 'bg-cyan-400'
              }`}
            />
            <span className="font-display text-[10.5px] font-bold tracking-[0.2em] uppercase">
              {cinemaRecording ? 'REC · CINEMA POV' : 'CINEMA POV'} · {formatTime(elapsedSec)}
            </span>
            <button
              id="stop-cinema-pov-btn"
              type="button"
              onClick={stopCinemaMode}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold tracking-[0.16em] uppercase transition-transform hover:scale-105"
              style={{
                background: cinemaRecording ? '#EF4444' : isDivine ? '#9A6B12' : '#00D4FF',
                color: cinemaRecording ? '#FFFFFF' : isDivine ? '#FFFDF8' : '#06101E',
              }}
            >
              <Square className="h-2.5 w-2.5 fill-current" />
              <span>{cinemaRecording ? (lang === 'id' ? 'Stop & Simpan' : 'Stop & Save') : 'Stop'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Bottom-Left Cinema Video Button (neatly beside icon-only AudioToggle) */}
      {!cinemaModeActive && (
        <div
          ref={wrapperRef}
          className="fixed bottom-5 left-5 sm:left-8 translate-x-[54px] sm:translate-x-[58px] z-30 select-none"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          <button
            id="cinema-video-btn"
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={lang === 'id' ? 'Mode Video POV Otomatis' : 'Autonomous Cinema POV Video Mode'}
            aria-expanded={menuOpen}
            className="editorial-cta text-[11px]"
          >
            <Video className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{lang === 'id' ? 'VIDEO POV' : 'CINEMA POV'}</span>
          </button>

          {hovered && !menuOpen && (
            <div
              role="tooltip"
              className="pointer-events-none absolute left-0 bottom-full mb-2.5 w-64 rounded-xl px-4 py-3 shadow-2xl backdrop-blur-md"
              style={{
                background: isDivine
                  ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.94))'
                  : 'linear-gradient(145deg, rgba(16, 20, 38, 0.96), rgba(10, 12, 24, 0.94))',
                border: isDivine
                  ? '1px solid rgba(184, 131, 20, 0.4)'
                  : '1px solid rgba(92, 238, 255, 0.36)',
                color: isDivine ? '#2A1C13' : '#F8FAFF',
              }}
            >
              <p
                className="font-display text-[10px] font-bold tracking-[0.2em] uppercase flex items-center gap-1.5"
                style={{ color: isDivine ? '#9A6B12' : '#5CEEFF' }}
              >
                <Clapperboard className="h-3 w-3" />
                <span>{lang === 'id' ? 'Video Sinematik Auto-POV' : 'Auto-POV Cinema Video'}</span>
              </p>
              <p className="mt-1 text-[11px] leading-relaxed opacity-90">
                {lang === 'id'
                  ? 'Gerakkan kamera secara otomatis dengan sudut POV sinematik mengelilingi website, atau rekam & unduh langsung sebagai file video (.mp4).'
                  : 'Automatically fly the camera on a cinematic POV showcase tour, or record & download directly as an .mp4 video.'}
              </p>
            </div>
          )}

          {menuOpen && (
            <div
              className="absolute left-0 bottom-full mb-2.5 w-72 rounded-xl p-4 shadow-2xl backdrop-blur-md space-y-3"
              style={{
                background: isDivine
                  ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.97), rgba(252, 236, 198, 0.95))'
                  : 'linear-gradient(145deg, rgba(16, 20, 38, 0.97), rgba(10, 12, 24, 0.95))',
                border: isDivine
                  ? '1px solid rgba(184, 131, 20, 0.44)'
                  : '1px solid rgba(92, 238, 255, 0.4)',
                color: isDivine ? '#2A1C13' : '#F8FAFF',
              }}
            >
              <div className="space-y-0.5">
                <p
                  className="font-display text-[10px] font-bold tracking-[0.2em] uppercase flex items-center gap-1.5"
                  style={{ color: isDivine ? '#9A6B12' : '#5CEEFF' }}
                >
                  <Clapperboard className="h-3.5 w-3.5" />
                  <span>{lang === 'id' ? 'Sutradara Video POV' : '3D Cinema Director'}</span>
                </p>
                <p className="text-[11px] opacity-80 leading-snug">
                  {lang === 'id'
                    ? 'Selalu mulai dari Dashboard → pilih mode (klik 2×) → masuk portal → Pos 00 → Profil → Kostum → Media (3d) → Galeri 360° (5d) → Pos 05–07 → berhenti di Pos 00.'
                    : 'Always starts at Dashboard → selects realm (2× click) → portal entry → Pos 00 → Profile → Costumes → Media (3s) → Gallery 360° (5s) → Pos 05–07 → stops at Pos 00.'}
                </p>
              </div>

              {/* Realm Picker: Mode Divine vs Mode Twilight */}
              <div className="grid grid-cols-2 gap-2">
                {(['divine', 'twilight'] as const).map((realm) => {
                  const active = selectedRealm === realm
                  return (
                    <button
                      key={realm}
                      type="button"
                      onClick={() => setSelectedRealm(realm)}
                      className="rounded-lg py-1.5 text-[10.5px] font-bold tracking-[0.16em] uppercase transition-all"
                      style={{
                        background: active
                          ? realm === 'divine'
                            ? 'linear-gradient(135deg, #F6D365, #D4AF37)'
                            : 'linear-gradient(135deg, #1E293B, #0F172A)'
                          : isDivine
                            ? 'rgba(184, 131, 20, 0.1)'
                            : 'rgba(255, 255, 255, 0.07)',
                        border: active
                          ? realm === 'divine'
                            ? '1px solid #B88314'
                            : '1px solid #5CEEFF'
                          : '1px solid transparent',
                        color: active
                          ? realm === 'divine'
                            ? '#2A1C13'
                            : '#5CEEFF'
                          : isDivine
                            ? '#5C4028'
                            : '#CBD6EA',
                      }}
                    >
                      {realm === 'divine' ? '☀ Divine' : '☽ Twilight'}
                    </button>
                  )
                })}
              </div>

              <div className="space-y-2 pt-1">
                <button
                  id="start-cinema-preview-btn"
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    startCinemaMode(false, selectedRealm)
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-[11px] font-bold tracking-[0.14em] uppercase transition-transform hover:scale-[1.02]"
                  style={{
                    background: isDivine
                      ? 'linear-gradient(135deg, #D4AF37, #B88314)'
                      : 'linear-gradient(135deg, #00D4FF, #3B82F6)',
                    color: isDivine ? '#FFFDF8' : '#050914',
                  }}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{lang === 'id' ? 'Mulai POV Otomatis' : 'Start Auto-POV Tour'}</span>
                </button>

                <button
                  id="start-cinema-record-btn"
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    startCinemaMode(true, selectedRealm)
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-[11px] font-bold tracking-[0.14em] uppercase transition-transform hover:scale-[1.02]"
                  style={{
                    background: 'rgba(239, 68, 68, 0.16)',
                    border: '1px solid rgba(239, 68, 68, 0.5)',
                    color: isDivine ? '#B91C1C' : '#FCA5A5',
                  }}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>
                    {lang === 'id'
                      ? `Unduh Video MP4 (${selectedRealm === 'divine' ? 'Divine' : 'Twilight'})`
                      : `Download MP4 (${selectedRealm === 'divine' ? 'Divine' : 'Twilight'})`}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  )
}
