import { useCallback, useEffect, useRef, useState } from 'react'
import { Clapperboard, Download, Film, Moon, Play, Square, Sun, Trash2, Video, X } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import {
  deleteVideoRecord,
  listVideoRecords,
  saveVideoRecord,
  type SavedVideoRecord,
} from '../../utils/VideoStorage'

/**
 * CinemaVideoDirector:
 * - Bottom-left VIDEO POV button next to AudioToggle.
 * - Realm picker: Divine (golden + spinning Sun) | Twilight (radiant cyan-blue + swaying Moon).
 * - "Mulai POV Otomatis": autonomous Dashboard -> 2x portal click -> Pos 00..07 -> stops at Pos 00.
 * - "Rekam Video": free-camera 60 FPS recording — move, scroll, drag, or switch realms freely while recording.
 * - "Unduh Video": opens the persistent browser-local video library (IndexedDB) listing all saved recordings
 *   with mode, duration, date/time, file size, individual Download, and Delete buttons.
 */
export function CinemaVideoDirector() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const cinemaModeActive = useAppStore((s) => s.cinemaModeActive)
  const startCinemaMode = useAppStore((s) => s.startCinemaMode)
  const stopCinemaMode = useAppStore((s) => s.stopCinemaMode)

  const [menuOpen, setMenuOpen] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [selectedRealm, setSelectedRealm] = useState<'divine' | 'twilight'>('divine')
  const [isRecording, setIsRecording] = useState(false)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [savedVideos, setSavedVideos] = useState<SavedVideoRecord[]>([])

  const wrapperRef = useRef<HTMLDivElement>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const recordStartMsRef = useRef<number>(0)
  const recordStartRealmRef = useRef<'divine' | 'twilight'>('divine')
  const recordSwitchedRealmRef = useRef<boolean>(false)

  const isDivine = activeRealm === 'divine' || phase === 'COVER_360'

  const refreshLibrary = useCallback(async () => {
    const rows = await listVideoRecords()
    setSavedVideos(rows)
  }, [])

  // Hydrate saved recordings from browser IndexedDB on mount
  useEffect(() => {
    void refreshLibrary()
  }, [refreshLibrary])

  // Track if user switched realms during a free-camera recording
  useEffect(() => {
    if (isRecording && activeRealm !== recordStartRealmRef.current) {
      recordSwitchedRealmRef.current = true
    }
  }, [isRecording, activeRealm])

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

  // Close library modal on Escape
  useEffect(() => {
    if (!libraryOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLibraryOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [libraryOpen])

  // Stop Auto-POV on Escape
  useEffect(() => {
    if (!cinemaModeActive) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') stopCinemaMode()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [cinemaModeActive, stopCinemaMode])

  // Elapsed timer while either Auto-POV or Free Recording is active
  const timerActive = cinemaModeActive || isRecording
  useEffect(() => {
    if (!timerActive) {
      setElapsedSec(0)
      return
    }
    const startMs = Date.now()
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startMs) / 1000))
    }, 500)
    return () => window.clearInterval(timer)
  }, [timerActive])

  const startFreeRecording = () => {
    const canvas = document.querySelector('canvas') as HTMLCanvasElement | null
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      return
    }

    try {
      const stream = canvas.captureStream(60)
      const mimeCandidates: Array<{ mime: string; ext: 'mp4' | 'webm' }> = [
        { mime: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
        { mime: 'video/mp4;codecs=avc1', ext: 'mp4' },
        { mime: 'video/mp4', ext: 'mp4' },
        { mime: 'video/webm;codecs=vp9', ext: 'webm' },
        { mime: 'video/webm;codecs=vp8', ext: 'webm' },
        { mime: 'video/webm', ext: 'webm' },
      ]
      const chosen = mimeCandidates.find((c) => MediaRecorder.isTypeSupported(c.mime))
      const mimeType = chosen?.mime ?? ''
      const fileExt: 'mp4' | 'webm' = chosen?.ext ?? 'mp4'

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 })
        : new MediaRecorder(stream)

      recordStartMsRef.current = Date.now()
      recordStartRealmRef.current = useAppStore.getState().activeRealm
      recordSwitchedRealmRef.current = false
      chunksRef.current = []

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data)
      }

      recorder.onstop = () => {
        const chunks = chunksRef.current
        chunksRef.current = []
        setIsRecording(false)
        if (chunks.length === 0) return

        const createdAt = Date.now()
        const durationSec = Math.max(1, Math.round((createdAt - recordStartMsRef.current) / 1000))
        const mode: 'divine' | 'twilight' | 'mixed' = recordSwitchedRealmRef.current
          ? 'mixed'
          : recordStartRealmRef.current
        const blob = new Blob(chunks, { type: mimeType || 'video/mp4' })
        const filename = `nephthya-anya-${mode}-${createdAt}.${fileExt}`

        const record: SavedVideoRecord = {
          id: `vid_${createdAt}_${Math.random().toString(36).slice(2, 7)}`,
          mode,
          durationSec,
          createdAt,
          sizeBytes: blob.size,
          ext: fileExt,
          mimeType: mimeType || 'video/mp4',
          filename,
          blob,
        }

        void saveVideoRecord(record).then(() => {
          void refreshLibrary()
        })
      }

      recorderRef.current = recorder
      recorder.start(500)
      setIsRecording(true)
      setMenuOpen(false)
    } catch {
      setIsRecording(false)
    }
  }

  const stopFreeRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop()
      } catch {
        setIsRecording(false)
      }
    } else {
      setIsRecording(false)
    }
  }

  const handleDownloadSaved = (rec: SavedVideoRecord) => {
    const url = URL.createObjectURL(rec.blob)
    const a = document.createElement('a')
    a.href = url
    a.download = rec.filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.setTimeout(() => URL.revokeObjectURL(url), 4000)
  }

  const handleDeleteSaved = async (id: string) => {
    await deleteVideoRecord(id)
    await refreshLibrary()
  }

  if (phase === 'PRELOADER') return null

  const formatTime = (s: number) => {
    const mm = String(Math.floor(s / 60)).padStart(2, '0')
    const ss = String(s % 60).padStart(2, '0')
    return `${mm}:${ss}`
  }

  const formatDate = (ms: number) => {
    return new Date(ms).toLocaleString(lang === 'id' ? 'id-ID' : 'en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <>
      {/* Active Recording or Auto-POV Floating Top-Center Pill */}
      {(cinemaModeActive || isRecording) && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 select-none">
          <div
            className="flex items-center gap-3 rounded-full px-4 py-2 shadow-2xl backdrop-blur-md"
            style={{
              background: isDivine
                ? 'linear-gradient(135deg, rgba(255, 250, 236, 0.94), rgba(252, 236, 198, 0.92))'
                : 'linear-gradient(135deg, rgba(14, 18, 36, 0.94), rgba(8, 12, 24, 0.92))',
              border: isRecording
                ? '1px solid rgba(239, 68, 68, 0.65)'
                : isDivine
                  ? '1px solid rgba(184, 131, 20, 0.5)'
                  : '1px solid rgba(92, 238, 255, 0.5)',
              color: isDivine ? '#2A1C13' : '#F8FAFF',
            }}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full animate-pulse ${
                isRecording ? 'bg-red-500' : isDivine ? 'bg-amber-500' : 'bg-cyan-400'
              }`}
            />
            <span className="font-display text-[10.5px] font-bold tracking-[0.2em] uppercase">
              {isRecording ? 'REC' : 'CINEMA POV'} · {formatTime(elapsedSec)}
            </span>
            <button
              id="stop-cinema-pov-btn"
              type="button"
              onClick={() => {
                if (isRecording) stopFreeRecording()
                if (cinemaModeActive) stopCinemaMode()
              }}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold tracking-[0.16em] uppercase transition-transform hover:scale-105"
              style={{
                background: isRecording ? '#EF4444' : isDivine ? '#9A6B12' : '#00D4FF',
                color: isRecording ? '#FFFFFF' : isDivine ? '#FFFDF8' : '#06101E',
              }}
            >
              <Square className="h-2.5 w-2.5 fill-current" />
              <span>
                {isRecording ? (lang === 'id' ? 'Stop & Simpan' : 'Stop & Save') : 'Stop'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Bottom-Left Cinema Video Button (neatly beside icon-only AudioToggle) */}
      {!cinemaModeActive && !isRecording && (
        <div
          ref={wrapperRef}
          className="fixed bottom-5 left-5 sm:left-8 translate-x-[54px] sm:translate-x-[58px] z-30 select-none"
        >
          <button
            id="cinema-video-btn"
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={lang === 'id' ? 'Mode Video POV' : 'Cinema POV Video Mode'}
            aria-expanded={menuOpen}
            className="editorial-cta text-[11px]"
          >
            <Video className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{lang === 'id' ? 'VIDEO POV' : 'CINEMA POV'}</span>
          </button>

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
              <p
                className="font-display text-[10px] font-bold tracking-[0.2em] uppercase flex items-center gap-1.5"
                style={{ color: isDivine ? '#9A6B12' : '#5CEEFF' }}
              >
                <Clapperboard className="h-3.5 w-3.5" />
                <span>{lang === 'id' ? 'Sutradara Video POV' : '3D Cinema Director'}</span>
              </p>

              {/* Inline keyframes for spinning Divine Sun & swaying Twilight Moon */}
              <style>{`
                @keyframes cinemaSunSpin {
                  from { transform: rotate(0deg); }
                  to { transform: rotate(360deg); }
                }
                @keyframes cinemaMoonSway {
                  0%, 100% { transform: rotate(-14deg) translateY(0px); }
                  50% { transform: rotate(14deg) translateY(-1.5px); }
                }
              `}</style>

              {/* Realm Picker: Mode Divine (Golden + Spinning Sun) vs Mode Twilight (Radiant Bright Blue + Swaying Moon) */}
              <div className="grid grid-cols-2 gap-2">
                {(['divine', 'twilight'] as const).map((realm) => {
                  const active = selectedRealm === realm
                  const isDivineBtn = realm === 'divine'
                  return (
                    <button
                      key={realm}
                      type="button"
                      onClick={() => setSelectedRealm(realm)}
                      className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-[10.5px] font-bold tracking-[0.16em] uppercase transition-all duration-300"
                      style={{
                        background: active
                          ? isDivineBtn
                            ? 'linear-gradient(135deg, #FFE169 0%, #F6D365 50%, #D4AF37 100%)'
                            : 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 52%, #00E5FF 100%)'
                          : isDivine
                            ? 'rgba(184, 131, 20, 0.1)'
                            : 'rgba(255, 255, 255, 0.07)',
                        border: active
                          ? isDivineBtn
                            ? '1.5px solid #B88314'
                            : '1.5px solid #E0F9FF'
                          : '1.5px solid transparent',
                        boxShadow: active
                          ? isDivineBtn
                            ? '0 0 16px rgba(246, 211, 101, 0.72), 0 0 28px rgba(212, 175, 55, 0.42)'
                            : '0 0 18px rgba(0, 229, 255, 0.9), 0 0 36px rgba(56, 189, 248, 0.62)'
                          : 'none',
                        color: active
                          ? isDivineBtn
                            ? '#2A1C13'
                            : '#041224'
                          : isDivine
                            ? '#5C4028'
                            : '#CBD6EA',
                      }}
                    >
                      {isDivineBtn ? (
                        <Sun
                          className="h-3.5 w-3.5 shrink-0"
                          style={{
                            animation: active ? 'cinemaSunSpin 7s linear infinite' : 'none',
                          }}
                        />
                      ) : (
                        <Moon
                          className="h-3.5 w-3.5 shrink-0"
                          style={{
                            animation: active ? 'cinemaMoonSway 2.4s ease-in-out infinite' : 'none',
                          }}
                        />
                      )}
                      <span>{isDivineBtn ? 'Divine' : 'Twilight'}</span>
                    </button>
                  )
                })}
              </div>

              {/* Clean Action Buttons — Zero Distracting Hover Popups */}
              <div className="space-y-2 pt-0.5">
                <button
                  id="start-cinema-preview-btn"
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    startCinemaMode(false, selectedRealm)
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-[11px] font-bold tracking-[0.14em] uppercase transition-transform duration-200 hover:scale-[1.02]"
                  style={{
                    background:
                      selectedRealm === 'divine'
                        ? 'linear-gradient(135deg, #E5B946, #B88314)'
                        : 'linear-gradient(135deg, #00E5FF, #0EA5E9)',
                    color: selectedRealm === 'divine' ? '#FFFDF8' : '#041224',
                  }}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{lang === 'id' ? 'Mulai POV Otomatis' : 'Start Auto-POV'}</span>
                </button>

                {/* Split 2-column bottom row: Rekam Video (Free Camera) | Unduh Video (Saved List) */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    id="start-cinema-record-btn"
                    type="button"
                    onClick={startFreeRecording}
                    className="flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-[10.5px] font-bold tracking-[0.12em] uppercase transition-transform duration-200 hover:scale-[1.03]"
                    style={{
                      background: 'rgba(239, 68, 68, 0.18)',
                      border: '1px solid rgba(239, 68, 68, 0.6)',
                      color: isDivine ? '#B91C1C' : '#FCA5A5',
                    }}
                  >
                    <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse shrink-0" />
                    <span>{lang === 'id' ? 'Rekam Video' : 'Record'}</span>
                  </button>

                  <button
                    id="download-cinema-video-btn"
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      void refreshLibrary()
                      setLibraryOpen(true)
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-[10.5px] font-bold tracking-[0.12em] uppercase transition-transform duration-200 hover:scale-[1.03]"
                    style={{
                      background:
                        savedVideos.length > 0
                          ? 'rgba(16, 185, 129, 0.22)'
                          : isDivine
                            ? 'rgba(184, 131, 20, 0.1)'
                            : 'rgba(255, 255, 255, 0.08)',
                      border:
                        savedVideos.length > 0
                          ? '1px solid rgba(16, 185, 129, 0.72)'
                          : isDivine
                            ? '1px solid rgba(184, 131, 20, 0.32)'
                            : '1px solid rgba(255, 255, 255, 0.2)',
                      color:
                        savedVideos.length > 0
                          ? isDivine
                            ? '#047857'
                            : '#6EE7B7'
                          : isDivine
                            ? '#5C4028'
                            : '#CBD6EA',
                    }}
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {lang === 'id'
                        ? savedVideos.length > 0
                          ? `Unduh (${savedVideos.length})`
                          : 'Unduh Video'
                        : savedVideos.length > 0
                          ? `Downloads (${savedVideos.length})`
                          : 'Download'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Persistent Browser-Local Video Recordings Library Modal */}
      {libraryOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 select-none"
          onClick={() => setLibraryOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl p-5 shadow-2xl space-y-4 max-h-[82vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: isDivine
                ? 'linear-gradient(145deg, rgba(255, 251, 240, 0.98), rgba(252, 238, 206, 0.97))'
                : 'linear-gradient(145deg, rgba(14, 20, 38, 0.98), rgba(8, 12, 26, 0.98))',
              border: isDivine
                ? '1.5px solid rgba(184, 131, 20, 0.45)'
                : '1.5px solid rgba(92, 238, 255, 0.42)',
              color: isDivine ? '#2A1C13' : '#F8FAFF',
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Film
                  className="h-5 w-5"
                  style={{ color: isDivine ? '#9A6B12' : '#5CEEFF' }}
                />
                <div>
                  <h3 className="font-display text-sm font-extrabold tracking-[0.18em] uppercase">
                    {lang === 'id' ? 'Daftar Rekaman Video' : 'Recorded Videos Library'}
                  </h3>
                  <p className="text-[11px] opacity-75">
                    {lang === 'id'
                      ? `${savedVideos.length} video tersimpan di penyimpanan lokal browser`
                      : `${savedVideos.length} videos saved in browser local storage`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLibraryOpen(false)}
                aria-label="Close"
                className="rounded-full p-1.5 opacity-75 hover:opacity-100 transition-opacity"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Video List Table */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {savedVideos.length === 0 ? (
                <div
                  className="rounded-xl py-10 px-4 text-center text-xs opacity-75"
                  style={{
                    border: isDivine
                      ? '1px dashed rgba(184, 131, 20, 0.35)'
                      : '1px dashed rgba(92, 238, 255, 0.3)',
                  }}
                >
                  {lang === 'id'
                    ? 'Belum ada video yang direkam. Klik Rekam Video di menu VIDEO POV untuk merekam jalur kameramu sendiri.'
                    : 'No recorded videos yet. Click Record in the VIDEO POV menu to capture your own camera path.'}
                </div>
              ) : (
                savedVideos.map((rec, idx) => {
                  const modeBadge =
                    rec.mode === 'divine'
                      ? { label: '☀ Divine', bg: 'rgba(212, 175, 55, 0.22)', color: isDivine ? '#8F6210' : '#F6D365' }
                      : rec.mode === 'twilight'
                        ? { label: '☽ Twilight', bg: 'rgba(0, 229, 255, 0.18)', color: isDivine ? '#0369A1' : '#5CEEFF' }
                        : { label: '✦ Dual Realm', bg: 'rgba(168, 85, 247, 0.2)', color: isDivine ? '#7E22CE' : '#D8B4FE' }
                  return (
                    <div
                      key={rec.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-3.5 py-3"
                      style={{
                        background: isDivine
                          ? 'rgba(184, 131, 20, 0.08)'
                          : 'rgba(255, 255, 255, 0.05)',
                        border: isDivine
                          ? '1px solid rgba(184, 131, 20, 0.22)'
                          : '1px solid rgba(92, 238, 255, 0.18)',
                      }}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-xs font-bold">
                            #{savedVideos.length - idx}
                          </span>
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-bold tracking-[0.12em] uppercase"
                            style={{ background: modeBadge.bg, color: modeBadge.color }}
                          >
                            {modeBadge.label}
                          </span>
                          <span className="text-[11px] font-mono font-semibold opacity-85">
                            {formatTime(rec.durationSec)}
                          </span>
                          <span className="text-[10.5px] opacity-70 uppercase">
                            {rec.ext} · {formatSize(rec.sizeBytes)}
                          </span>
                        </div>
                        <p className="text-[11px] opacity-75">{formatDate(rec.createdAt)}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleDownloadSaved(rec)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[10.5px] font-bold tracking-[0.12em] uppercase transition-transform hover:scale-105"
                          style={{
                            background: isDivine
                              ? 'linear-gradient(135deg, #D4AF37, #B88314)'
                              : 'linear-gradient(135deg, #00E5FF, #0EA5E9)',
                            color: isDivine ? '#FFFDF8' : '#041224',
                          }}
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>{lang === 'id' ? 'Unduh' : 'Download'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleDeleteSaved(rec.id)}
                          aria-label={lang === 'id' ? 'Hapus Video' : 'Delete Video'}
                          className="inline-flex items-center justify-center rounded-lg p-1.5 transition-transform hover:scale-105"
                          style={{
                            background: 'rgba(239, 68, 68, 0.16)',
                            border: '1px solid rgba(239, 68, 68, 0.45)',
                            color: isDivine ? '#B91C1C' : '#FCA5A5',
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
