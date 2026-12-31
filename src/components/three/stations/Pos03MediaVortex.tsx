import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Calendar, Maximize2, Minimize2, Play, Radio, Youtube } from 'lucide-react'
import * as THREE from 'three'
import { useAppStore } from '../../../store/useAppStore'
import type { VideoCategory, VideoItem } from '../../../types/data'
import { REALM_ASSETS } from '../../../utils/AssetRegistry'
import { CharacterDepthPlane } from '../CharacterDepthPlane'
import { StationFocusGroup } from './StationFocusGroup'

const CATEGORIES: Array<{ key: VideoCategory; en: string; id: string }> = [
  { key: 'all', en: 'All', id: 'Semua' },
  { key: 'live', en: 'Live', id: 'Live' },
  { key: 'cover', en: 'Cover', id: 'Cover' },
  { key: 'shorts', en: 'Shorts', id: 'Shorts' },
]

const CHANNEL_ID = 'UC2EuxVDjpoEd-wdEmz5nfOA'

function classifyVideo(title: string): { category: Exclude<VideoCategory, 'all'>; badge: { en: string; id: string } } {
  const low = title.toLowerCase()
  if (/(karaoke|cover|song|singing|nyanyi|musik|mv)/.test(low)) {
    return { category: 'cover', badge: { en: 'COVER', id: 'COVER' } }
  }
  if (/(short|intro|q&a|membership|clip)/.test(low)) {
    return { category: 'shorts', badge: { en: 'SHORTS', id: 'SHORTS' } }
  }
  return { category: 'live', badge: { en: 'LIVE', id: 'TERBARU' } }
}

function formatReleaseDate(raw: string | undefined, lang: 'en' | 'id'): string {
  if (!raw) return ''
  const parsed = new Date(raw.includes('T') || raw.includes(' ') ? raw : `${raw}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return raw
  return parsed.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/**
 * POS 03 — Media Showcase
 * Divine  : Golden Media Vortex
 * Twilight: Cyber Media Vortex
 * - Locked steady viewport (zero cursor parallax drift).
 * - Real-time YouTube RSS live sync (fetches latest uploads + exact release dates automatically).
 * - Minimize (latest videos only) & Maximize (full ordered video list scrolling downward).
 * - Category filter (All, Live, Cover, Shorts) + Click to open VideoModal.
 */
export function Pos03MediaVortex() {
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const currentPos = useAppStore((s) => s.currentPos)
  const videosData = useAppStore((s) => s.data.videos)
  const videoFilter = useAppStore((s) => s.videoFilter)
  const setVideoFilter = useAppStore((s) => s.setVideoFilter)
  const setActiveVideo = useAppStore((s) => s.setActiveVideo)

  const [hoveredBlade, setHoveredBlade] = useState(false)
  const [hoveredVideo, setHoveredVideo] = useState<VideoItem | null>(null)
  const [previewVideoId, setPreviewVideoId] = useState<string | null>(null)
  const [previewReady, setPreviewReady] = useState(false)
  const [isMaximized, setIsMaximized] = useState(false)
  const [liveVideos, setLiveVideos] = useState<VideoItem[] | null>(null)
  const [isLiveSynced, setIsLiveSynced] = useState(false)
  const vortexRef = useRef<THREE.Group>(null)
  const orbitAngleRef = useRef(0)

  const isDivine = activeRealm === 'divine'
  const spec = REALM_ASSETS[activeRealm].pos03_pose

  // Short hover-intent delay (220ms) before mounting live muted YouTube preview iframe
  useEffect(() => {
    setPreviewReady(false)
    if (!hoveredVideo || currentPos !== 3) {
      setPreviewVideoId(null)
      return
    }
    const timer = window.setTimeout(() => {
      setPreviewVideoId(hoveredVideo.id)
    }, 220)
    return () => window.clearTimeout(timer)
  }, [hoveredVideo, currentPos])

  // Real-time YouTube channel feed sync (runs immediately + refreshes every 3 minutes)
  useEffect(() => {
    let active = true
    const channelId = videosData?.channelId || CHANNEL_ID

    const syncLiveFeed = async () => {
      try {
        const rssUrl = encodeURIComponent(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`)
        const res = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${rssUrl}`, {
          cache: 'no-store',
        })
        if (!res.ok) return
        const payload = await res.json()
        if (!active || payload?.status !== 'ok' || !Array.isArray(payload.items)) return

        const existingMap = new Map((videosData?.videos ?? []).map((v) => [v.id, v]))
        const parsed: VideoItem[] = []

        for (const item of payload.items) {
          const link = String(item.link || '')
          const isShortUrl = link.includes('/shorts/')
          const idMatch = link.match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/)
          const vid = idMatch?.[1] || String(item.guid || '').replace('yt:video:', '')
          if (!vid || vid.length !== 11) continue
          const title = String(item.title || '').trim()
          const existing = existingMap.get(vid)
          const classified = isShortUrl
            ? { category: 'shorts' as const, badge: { en: 'SHORTS', id: 'SHORTS' } }
            : classifyVideo(title)
          const pubDate = String(item.pubDate || '').slice(0, 10)

          parsed.push({
            id: vid,
            url: isShortUrl ? `https://www.youtube.com/shorts/${vid}` : `https://www.youtube.com/watch?v=${vid}`,
            category: existing?.category ?? classified.category,
            badge: existing?.badge ?? classified.badge,
            title: { en: title, id: title },
            description: existing?.description ?? {
              en: 'Latest upload on Nephthya Anya Ch. [ UVER ID ].',
              id: 'Konten terbaru di Nephthya Anya Ch. [ UVER ID ].',
            },
            meta: existing?.meta ?? 'YouTube',
            published: pubDate || existing?.published || '',
          })
        }

        if (parsed.length > 0 && active) {
          setLiveVideos(parsed)
          setIsLiveSynced(true)
        }
      } catch {
        // Silently retain synced videos.json dataset if offline or rate-limited
      }
    }

    syncLiveFeed()
    const timer = window.setInterval(syncLiveFeed, 180_000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [videosData])

  const allVideos = useMemo(() => {
    const mergedMap = new Map<string, VideoItem>()
    // 1. Live YouTube RSS feed is already strictly newest-uploaded first
    for (const v of liveVideos ?? []) {
      mergedMap.set(v.id, v)
    }
    // 2. Append non-shorts from videos.json (streams & videos newest-first), then shorts
    const fallbackList = videosData?.videos ?? []
    for (const v of fallbackList) {
      if (v.category !== 'shorts' && !mergedMap.has(v.id)) {
        mergedMap.set(v.id, v)
      }
    }
    for (const v of fallbackList) {
      if (v.category === 'shorts' && !mergedMap.has(v.id)) {
        mergedMap.set(v.id, v)
      }
    }
    return Array.from(mergedMap.values())
  }, [liveVideos, videosData])

  const filteredVideos = useMemo(() => {
    if (videoFilter === 'all') return allVideos
    return allVideos.filter((v) => v.category === videoFilter)
  }, [allVideos, videoFilter])

  // Minimized: show only the latest 4 videos in one compact row; Maximized: show full ordered list
  const displayedVideos = useMemo(
    () => (isMaximized ? filteredVideos : filteredVideos.slice(0, 4)),
    [filteredVideos, isMaximized]
  )

  const blades = useMemo(() => {
    const result: VideoItem[][] = [[], [], [], [], [], []]
    filteredVideos.forEach((v, idx) => {
      result[idx % 6].push(v)
    })
    return result
  }, [filteredVideos])

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const angularSpeed = hoveredBlade ? 0.04 : isDivine ? 0.16 : 0.24
    orbitAngleRef.current += dt * angularSpeed
    if (vortexRef.current) {
      vortexRef.current.rotation.y = orbitAngleRef.current
    }
  })

  return (
    <StationFocusGroup index={3}>
      {/* 6 Curved 3D Kinetic Marquee Blades in Background Orbit */}
      <group ref={vortexRef} position={[0, 0.4, -3.8]}>
        {blades.map((_, bladeIdx) => {
          const thetaStart = (bladeIdx / 6) * Math.PI * 2
          return (
            <mesh
              key={bladeIdx}
              position={[0, (bladeIdx % 2 === 0 ? 1 : -1) * 0.65, 0]}
              onPointerOver={() => setHoveredBlade(true)}
              onPointerOut={() => setHoveredBlade(false)}
            >
              <cylinderGeometry args={[8.4, 8.4, 2.2, 20, 1, true, thetaStart, Math.PI / 3.8]} />
              <meshStandardMaterial
                color={isDivine ? '#FFF4E2' : '#0E0A1A'}
                emissive={isDivine ? '#D4AF37' : bladeIdx % 2 === 0 ? '#00F0FF' : '#FF2A85'}
                emissiveIntensity={hoveredBlade ? 0.72 : 0.34}
                transparent
                opacity={0.45}
                side={THREE.DoubleSide}
                wireframe={!isDivine}
              />
            </mesh>
          )
        })}
      </group>

      {/* Dynamic Full-Body Transparent Character on Right Flank (stays transparent!) */}
      <CharacterDepthPlane
        assetPath={spec.path}
        realm={activeRealm}
        title={spec.title}
        subtitle={spec.subtitle}
        width={4.2}
        height={6.0}
        position={[5.0, -0.2, 0.4]}
        rotation={[0, -0.26, 0]}
        anchorY={spec.anchorY}
        scale={spec.scale}
      />

      {/* Spacious Forward-Positioned Media Vortex Panel with Real-Time Sync, Go Watch YouTube & Minimize/Maximize */}
      {currentPos === 3 && (
        <Html position={[-0.65, 0.2, 2.25]} center transform={false} style={{ pointerEvents: 'auto' }}>
          <div
            className="spatial-info-veil w-[95vw] max-w-[1180px] select-none space-y-5 transition-all duration-300"
            onMouseEnter={() => setHoveredBlade(true)}
            onMouseLeave={() => {
              setHoveredBlade(false)
              setHoveredVideo(null)
            }}
          >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <p className="borderless-eyebrow">
                    POS 03 · {isDivine ? 'GOLDEN MEDIA VORTEX' : 'CYBER MEDIA VORTEX'}
                  </p>
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold tracking-[0.16em] uppercase"
                    style={{
                      background: isDivine ? 'rgba(184, 131, 20, 0.14)' : 'rgba(92, 238, 255, 0.14)',
                      color: isDivine ? '#9A6B12' : '#5CEEFF',
                    }}
                  >
                    <Radio className="h-2.5 w-2.5 animate-pulse" />
                    <span>{isLiveSynced ? 'REAL-TIME' : 'AUTO-SYNC'}</span>
                  </span>
                </div>
                <h2 className="borderless-heading text-2xl sm:text-4xl font-bold mt-1">
                  {lang === 'id' ? 'Livestream, Cover & Sorotan' : 'Streams, Covers & Highlights'}
                </h2>
              </div>

              {/* Filter Tabs + Minimize / Maximize Toggle + Icon-Only YouTube "Go Watch" Button */}
              <div className="flex flex-wrap items-center gap-4">
                {CATEGORIES.map((cat) => {
                  const active = videoFilter === cat.key
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setVideoFilter(cat.key)}
                      className={`text-xs tracking-[0.2em] uppercase transition-opacity ${
                        active ? 'opacity-100 font-semibold' : 'opacity-55 hover:opacity-90'
                      }`}
                      style={{ color: active ? 'var(--realm-accent)' : 'var(--realm-ink)' }}
                    >
                      {cat[lang]}
                    </button>
                  )
                })}

                <button
                  id="pos03-toggle-expand-btn"
                  type="button"
                  onClick={() => setIsMaximized((v) => !v)}
                  className="editorial-cta text-[11px] py-1"
                  aria-label={
                    isMaximized
                      ? lang === 'id'
                        ? 'Perkecil daftar video'
                        : 'Minimize video list'
                      : lang === 'id'
                        ? 'Perbesar semua daftar video'
                        : 'Maximize all videos'
                  }
                >
                  {isMaximized ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" />
                      <span>{lang === 'id' ? 'Perkecil' : 'Minimize'}</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" />
                      <span>
                        {lang === 'id'
                          ? `Semua (${filteredVideos.length})`
                          : `All (${filteredVideos.length})`}
                      </span>
                    </>
                  )}
                </button>

                {/* Icon-Only YouTube "Go Watch" Button with Interactive Visual Hover Card */}
                <div className="group relative">
                  <a
                    id="pos03-go-watch-youtube-btn"
                    href="https://www.youtube.com/@nephthyaanya"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={
                      lang === 'id'
                        ? 'Go Watch — Tonton Langsung di Channel YouTube Nephthya Anya'
                        : 'Go Watch — Watch Directly on Nephthya Anya YouTube Channel'
                    }
                    className="editorial-cta p-2.5"
                  >
                    <Youtube className="anim-youtube h-5 w-5 text-[#EF4444]" />
                  </a>

                  <div
                    role="tooltip"
                    className="pointer-events-none absolute right-0 top-full mt-2.5 w-64 rounded-xl px-4 py-3 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 z-40 shadow-2xl backdrop-blur-md"
                    style={{
                      background: isDivine
                        ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.97), rgba(252, 236, 198, 0.95))'
                        : 'linear-gradient(145deg, rgba(16, 20, 38, 0.97), rgba(10, 12, 24, 0.95))',
                      border: isDivine
                        ? '1px solid rgba(239, 68, 68, 0.42)'
                        : '1px solid rgba(239, 68, 68, 0.5)',
                      color: isDivine ? '#2A1C13' : '#F8FAFF',
                    }}
                  >
                    <p className="font-display text-[10.5px] font-extrabold tracking-[0.22em] uppercase text-[#EF4444]">
                      GO WATCH · YOUTUBE
                    </p>
                    <p className="mt-1 text-[11.5px] leading-relaxed opacity-90">
                      {lang === 'id'
                        ? 'Ayo tonton langsung di channel resmi YouTube Nephthya Anya — nikmati livestream, cover lagu, dan shorts terbaru!'
                        : 'Watch directly on Nephthya Anya’s official YouTube channel — catch live streams, song covers, and shorts!'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="hairline-rule w-full" />

            {/* Minimized (latest 4 only) vs Maximized (full vertical list with independent scroll) */}
            <div
              onWheel={(e) => {
                if (isMaximized) e.stopPropagation()
              }}
              className={`grid gap-4 pr-1 transition-all duration-300 ${
                isMaximized
                  ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 max-h-[68vh] overflow-y-auto'
                  : 'grid-cols-2 sm:grid-cols-4'
              }`}
            >
              {displayedVideos.map((video) => {
                const isHovered = hoveredVideo?.id === video.id
                const isPreviewing = previewVideoId === video.id
                const releaseDate = formatReleaseDate(video.published, lang)
                return (
                  <button
                    key={video.id}
                    type="button"
                    onMouseEnter={() => setHoveredVideo(video)}
                    onMouseLeave={() => {
                      setHoveredVideo((prev) => (prev?.id === video.id ? null : prev))
                      setPreviewVideoId((prev) => (prev === video.id ? null : prev))
                    }}
                    onClick={() => {
                      setPreviewVideoId(null)
                      setActiveVideo(video)
                    }}
                    className={`group text-left transition-transform duration-300 ${
                      isHovered ? '-translate-y-1 scale-[1.03]' : ''
                    } ${!isDivine ? 'hover-micro-glitch' : ''}`}
                  >
                    <div
                      className="relative aspect-video w-full overflow-hidden rounded-lg bg-black"
                      style={{
                        transform: 'translateZ(0)',
                        backfaceVisibility: 'hidden',
                        boxShadow: isHovered
                          ? isDivine
                            ? '0 0 22px rgba(212,175,55,0.55)'
                            : '0 0 22px rgba(0,240,255,0.55)'
                          : '0 8px 20px rgba(0,0,0,0.3)',
                      }}
                    >
                      <img
                        src={`https://i.ytimg.com/vi/${video.id}/maxresdefault.jpg`}
                        onError={(e) => {
                          const img = e.currentTarget
                          if (!img.dataset.fallback) {
                            img.dataset.fallback = '1'
                            img.src = `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`
                          }
                        }}
                        alt={video.title[lang]}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />

                      {/* Live Muted Moving Video Preview — fades in smoothly ONLY after YouTube loads (zero blink) */}
                      {isPreviewing && (
                        <iframe
                          src={`https://www.youtube.com/embed/${video.id}?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&playsinline=1&loop=1&playlist=${video.id}`}
                          title={`Preview ${video.title[lang]}`}
                          allow="autoplay; encrypted-media; picture-in-picture"
                          onLoad={() => {
                            window.setTimeout(() => setPreviewReady(true), 320)
                          }}
                          className={`pointer-events-none absolute inset-0 h-full w-full scale-[1.12] transition-opacity duration-500 ${
                            previewReady ? 'opacity-100' : 'opacity-0'
                          }`}
                        />
                      )}

                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                      <span
                        className="pointer-events-none absolute top-1.5 left-1.5 text-[9px] font-semibold tracking-[0.18em] uppercase px-1.5 py-0.5 rounded"
                        style={{
                          background: isDivine ? 'rgba(255,244,235,0.9)' : 'rgba(5,4,10,0.84)',
                          color: isDivine ? '#2C1E16' : '#00F0FF',
                        }}
                      >
                        {video.badge[lang]}
                      </span>
                      {isPreviewing && (
                        <span
                          className="pointer-events-none absolute top-1.5 right-1.5 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[8.5px] font-bold tracking-[0.16em] uppercase"
                          style={{
                            background: 'rgba(0, 0, 0, 0.72)',
                            color: isDivine ? '#F6D365' : '#5CEEFF',
                          }}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                          <span>PREVIEW</span>
                        </span>
                      )}
                      {!isPreviewing && (
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <span
                            className="flex h-8 w-8 items-center justify-center rounded-full"
                            style={{
                              background: isDivine ? 'rgba(212,175,55,0.92)' : 'rgba(0,240,255,0.92)',
                              color: '#05040A',
                            }}
                          >
                            <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                          </span>
                        </span>
                      )}
                    </div>
                    <p className="borderless-body text-[11px] font-semibold mt-1.5 line-clamp-2 leading-snug">
                      {video.title[lang]}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] borderless-muted">
                      {releaseDate && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-2.5 w-2.5 shrink-0" />
                          <span>{releaseDate}</span>
                        </span>
                      )}
                      {video.meta && <span>· {video.meta}</span>}
                    </div>
                  </button>
                )
              })}
            </div>

            {hoveredVideo && (
              <p className="borderless-muted text-xs line-clamp-1">
                {hoveredVideo.description[lang]}
              </p>
            )}
          </div>
        </Html>
      )}
    </StationFocusGroup>
  )
}
