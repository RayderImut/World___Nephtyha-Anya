import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Calendar, Maximize2, Minimize2, Play, Radio, Youtube } from 'lucide-react'
import * as THREE from 'three'
import { useAppStore } from '../../../store/useAppStore'
import type { VideoCategory, VideoItem } from '../../../types/data'
import { REALM_ASSETS, resolveImageSrc } from '../../../utils/AssetRegistry'
import { CharacterDepthPlane } from '../CharacterDepthPlane'
import { StationFocusGroup } from './StationFocusGroup'

const CATEGORIES: Array<{ key: VideoCategory; en: string; id: string }> = [
  { key: 'all', en: 'All', id: 'Semua' },
  { key: 'live', en: 'Latest Streams', id: 'Live Terbaru' },
  { key: 'cover', en: 'Cover Songs', id: 'Cover Lagu' },
  { key: 'shorts', en: 'Shorts', id: 'Shorts' },
]

const CHANNEL_ID = 'UC2EuxVDjpoEd-wdEmz5nfOA'

function classifyVideo(title: string): {
  category: Exclude<VideoCategory, 'all'>
  badge: { en: string; id: string }
} {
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
 * 3D Tilted Glowing Orbital Ribbon + Animated Audio Waveform Bars
 * Sweeps behind the center character's shoulders and in front of her waist/hips.
 */
function OrbitalMediaRibbon({ isDivine, slowed }: { isDivine: boolean; slowed: boolean }) {
  const waveGroupRef = useRef<THREE.Group>(null)
  const barRefs = useRef<Array<THREE.Mesh | null>>([])

  const barSpecs = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => {
        const theta = (i / 40) * Math.PI * 2
        const r = 5.45
        return {
          x: Math.cos(theta) * r,
          z: Math.sin(theta) * r,
          phase: i * 0.45,
          baseH: 0.25 + ((i * 7) % 5) * 0.14,
        }
      }),
    []
  )

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const t = state.clock.getElapsedTime()
    if (waveGroupRef.current) {
      waveGroupRef.current.rotation.y += dt * (slowed ? 0.06 : isDivine ? 0.18 : 0.24)
    }
    for (let i = 0; i < barSpecs.length; i++) {
      const m = barRefs.current[i]
      if (!m) continue
      const pulse = 0.55 + Math.abs(Math.sin(t * 2.4 + barSpecs[i].phase)) * 1.15
      m.scale.y = barSpecs[i].baseH * pulse
    }
  })

  return (
    <group position={[0, -0.1, 0]} rotation={[0.32, 0.08, -0.22]}>
      {/* Primary Luminous Orbital Ribbon */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[5.45, 0.075, 16, 120]} />
        <meshBasicMaterial
          color={isDivine ? '#F6D365' : '#00F0FF'}
          transparent
          opacity={isDivine ? 0.85 : 0.78}
        />
      </mesh>

      {/* Secondary Halo Trail */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}>
        <torusGeometry args={[5.82, 0.032, 12, 120]} />
        <meshBasicMaterial
          color={isDivine ? '#FFF3C4' : '#FF2A85'}
          transparent
          opacity={0.55}
        />
      </mesh>

      {/* Inner Soft Shimmer Ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
        <torusGeometry args={[5.05, 0.025, 12, 100]} />
        <meshBasicMaterial
          color={isDivine ? '#E5B95C' : '#7CEEFF'}
          transparent
          opacity={0.48}
        />
      </mesh>

      {/* Orbiting 3D Audio Waveform Visualizer Bars */}
      <group ref={waveGroupRef}>
        {barSpecs.map((b, idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              barRefs.current[idx] = el
            }}
            position={[b.x, 0, b.z]}
          >
            <boxGeometry args={[0.045, 1.0, 0.045]} />
            <meshBasicMaterial
              color={isDivine ? '#E9C46A' : idx % 2 === 0 ? '#5CEEFF' : '#FF5C9E'}
              transparent
              opacity={0.75}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/**
 * POS 03 — 3D Orbital Media Vortex (Matching Reference Concept)
 * - Center Transparent Hero Character (placeholder ready for final character photo).
 * - Tilted Glowing 3D Orbital Ribbon + Animated Audio Waveform Bars wrapping around character.
 * - 4 Orbiting Glassmorphic Media Cards in the 4 quadrants:
 *   Top-Left: Stream Archives (2x3 grid), Top-Right: Original / Cover Songs,
 *   Bottom-Left: Music Videos, Bottom-Right: Clips & Shorts (3 vertical 9:16 cards).
 * - Flanking Minimalist Side Labels + Full Maximize Video List Drawer + Go Watch YouTube Button.
 * - Real-time YouTube RSS live sync + release dates + live muted hover previews.
 */
export function Pos03MediaVortex() {
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const currentPos = useAppStore((s) => s.currentPos)
  const videosData = useAppStore((s) => s.data.videos)
  const videoFilter = useAppStore((s) => s.videoFilter)
  const setVideoFilter = useAppStore((s) => s.setVideoFilter)
  const setActiveVideo = useAppStore((s) => s.setActiveVideo)
  const setLightboxItem = useAppStore((s) => s.setLightboxItem)

  const [hoveredOrbit, setHoveredOrbit] = useState(false)
  const [hoveredVideo, setHoveredVideo] = useState<VideoItem | null>(null)
  const [previewVideoId, setPreviewVideoId] = useState<string | null>(null)
  const [previewReady, setPreviewReady] = useState(false)
  const [isMaximized, setIsMaximized] = useState(false)
  const [liveVideos, setLiveVideos] = useState<VideoItem[] | null>(null)
  const [isLiveSynced, setIsLiveSynced] = useState(false)

  // True 3D orbital animation state for the 4 compact media cards revolving around the middle & behind the center character
  const orbitPhaseRef = useRef(0.35)
  const orbitCardRefs = useRef<Array<THREE.Group | null>>([null, null, null, null])
  const orbitDomRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null])

  const isDivine = activeRealm === 'divine'
  const spec = REALM_ASSETS[activeRealm].pos03_pose
  const heroImgSrc = useMemo(
    () => resolveImageSrc(spec.path, activeRealm, 'character', spec.title, spec.subtitle),
    [spec.path, activeRealm, spec.title, spec.subtitle]
  )

  useFrame((_, rawDelta) => {
    if (currentPos !== 3 || isMaximized) return
    const dt = Math.min(rawDelta, 0.05)
    // Continuous smooth rotation — NEVER stops when hovering a video card
    const speed = isDivine ? 0.22 : 0.25
    orbitPhaseRef.current = (orbitPhaseRef.current + dt * speed) % (Math.PI * 2)

    // Wide Saturn-ring orbit outside & around the center character:
    // Front arc (z = +2.9) glides in front, sides (x = ±7.4) flank cleanly, back arc (z = -2.9) passes behind!
    const rx = 7.4
    const rz = 2.9
    const tiltY = 0.72

    for (let i = 0; i < 4; i++) {
      const grp = orbitCardRefs.current[i]
      if (!grp) continue
      const theta = orbitPhaseRef.current + (i * Math.PI) / 2
      const sinT = Math.sin(theta)
      const cosT = Math.cos(theta)
      const x = cosT * rx
      const z = sinT * rz
      const y = -cosT * tiltY - 0.1
      grp.position.set(x, y, z)

      // Smooth 3D perspective scaling; front/back layering is handled automatically by Drei zIndexRange={[1000, 0]}
      const domEl = orbitDomRefs.current[i]
      if (domEl) {
        const depthScale = 0.84 + ((sinT + 1) * 0.5) * 0.2
        domEl.style.opacity = '0.98'
        domEl.style.transform = `scale(${depthScale.toFixed(3)})`
        domEl.style.pointerEvents = 'auto'
      }
    }
  })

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
        const rssUrl = encodeURIComponent(
          `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`
        )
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
            url: isShortUrl
              ? `https://www.youtube.com/shorts/${vid}`
              : `https://www.youtube.com/watch?v=${vid}`,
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
    for (const v of liveVideos ?? []) {
      mergedMap.set(v.id, v)
    }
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

  const streamVideos = useMemo(() => {
    const list = allVideos.filter((v) => v.category === 'live')
    return (list.length > 0 ? list : allVideos).slice(0, 6)
  }, [allVideos])

  const coverVideo = useMemo(() => {
    const covers = allVideos.filter((v) => v.category === 'cover')
    return covers[0] ?? allVideos[1] ?? allVideos[0] ?? null
  }, [allVideos])

  const musicVideo = useMemo(() => {
    const covers = allVideos.filter((v) => v.category === 'cover')
    return covers[1] ?? allVideos[2] ?? allVideos[0] ?? null
  }, [allVideos])

  const shortVideos = useMemo(() => {
    const list = allVideos.filter((v) => v.category === 'shorts')
    return (list.length > 0 ? list : allVideos).slice(0, 3)
  }, [allVideos])

  const filteredVideos = useMemo(() => {
    if (videoFilter === 'all') return allVideos
    return allVideos.filter((v) => v.category === videoFilter)
  }, [allVideos, videoFilter])

  const glassCardStyle = {
    background: isDivine
      ? 'linear-gradient(155deg, rgba(255, 250, 234, 0.84), rgba(246, 232, 194, 0.72))'
      : 'linear-gradient(155deg, rgba(16, 22, 44, 0.86), rgba(10, 14, 30, 0.78))',
    border: isDivine
      ? '1.5px solid rgba(212, 175, 55, 0.65)'
      : '1.5px solid rgba(92, 238, 255, 0.55)',
    boxShadow: isDivine
      ? '0 18px 36px -14px rgba(145, 102, 18, 0.32), inset 0 0 18px rgba(255, 245, 210, 0.45)'
      : '0 20px 40px -14px rgba(0, 0, 0, 0.68), inset 0 0 18px rgba(0, 240, 255, 0.14)',
  }

  const openCategoryDrawer = (cat: VideoCategory) => {
    setVideoFilter(cat)
    setIsMaximized(true)
  }

  const renderVideoThumb = (video: VideoItem, tall = false) => {
    const isPreviewing = previewVideoId === video.id
    return (
      <div
        className={`relative w-full overflow-hidden rounded-lg bg-black ${
          tall ? 'aspect-[9/14]' : 'aspect-video'
        }`}
        style={{ transform: 'translateZ(0)', backfaceVisibility: 'hidden' }}
      >
        <img
          src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
          alt={video.title[lang]}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {isPreviewing && (
          <iframe
            src={`https://www.youtube.com/embed/${video.id}?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&playsinline=1&loop=1&playlist=${video.id}`}
            title={`Preview ${video.title[lang]}`}
            allow="autoplay; encrypted-media; picture-in-picture"
            onLoad={() => {
              window.setTimeout(() => setPreviewReady(true), 320)
            }}
            className={`pointer-events-none absolute inset-0 h-full w-full scale-[1.14] transition-opacity duration-500 ${
              previewReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        {!isPreviewing && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-full shadow-lg"
              style={{
                background: isDivine ? 'rgba(212,175,55,0.92)' : 'rgba(0,240,255,0.92)',
                color: '#05040A',
              }}
            >
              <Play className="h-3 w-3 fill-current ml-0.5" />
            </span>
          </span>
        )}
      </div>
    )
  }

  return (
    <StationFocusGroup index={3}>
      {/* Tilted 3D Glowing Orbital Ribbon + Animated Audio Waveform Bars */}
      <OrbitalMediaRibbon isDivine={isDivine} slowed={hoveredOrbit} />

      {/* Center Hero Character Cutout:
          - During active Pos 03: rendered as z-index 20 DOM layer so ALL orbiting video cards (z-index 5)
            physically pass BEHIND her transparent silhouette — impossible to appear in front!
          - Clickable to open Lightbox with isolated scroll-wheel zoom (100%–400%). */}
      {currentPos === 3 && !isMaximized ? (
        <Html
          position={[0, -0.2, 0]}
          center
          transform
          distanceFactor={6.2}
          zIndexRange={[1000, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <button
            type="button"
            onClick={() =>
              setLightboxItem({
                title: isDivine
                  ? lang === 'id'
                    ? 'Nephthya Anya · Mode Divine (Media Hub)'
                    : 'Nephthya Anya · Divine Mode (Media Hub)'
                  : lang === 'id'
                    ? 'Nephthya Anya · Mode Twilight (Media Hub)'
                    : 'Nephthya Anya · Twilight Mode (Media Hub)',
                subtitle: isDivine ? 'POS 03 · GOLDEN MEDIA VORTEX' : 'POS 03 · CYBER MEDIA VORTEX',
                caption: isDivine
                  ? lang === 'id'
                    ? 'Sang Dewi Nephthya Anya memandu seluruh arsip live stream, lagu cover, dan video musik YouTube resmi dalam balutan cahaya emas.'
                    : 'Goddess Nephthya Anya presides over all official YouTube livestreams, cover songs, and music videos in sunlit gold.'
                  : lang === 'id'
                    ? 'Sisi Twilight Nephthya Anya menguasai pusaran media malam — arsip live stream, lagu, dan shorts terbaru.'
                    : 'Nephthya Anya’s Twilight persona commands the cyber media vortex of official livestreams, songs, and shorts.',
                assetPath: spec.path,
                realm: activeRealm,
                variant: 'character',
                slotIndex: 300,
              })
            }
            aria-label={lang === 'id' ? 'Perbesar Gambar Pos 03' : 'Zoom Pos 03 Character'}
            className="group relative flex items-center justify-center cursor-zoom-in select-none focus:outline-none"
            style={{
              pointerEvents: 'auto',
              width: '390px',
              height: '560px',
              background: 'transparent',
            }}
          >
            <img
              src={heroImgSrc}
              alt={spec.title}
              draggable={false}
              className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
              style={{
                filter: isDivine
                  ? 'drop-shadow(0 16px 32px rgba(184, 131, 20, 0.28))'
                  : 'drop-shadow(0 16px 34px rgba(0, 229, 255, 0.24))',
              }}
            />
          </button>
        </Html>
      ) : (
        <CharacterDepthPlane
          assetPath={spec.path}
          realm={activeRealm}
          title={spec.title}
          subtitle={spec.subtitle}
          width={6.2}
          height={9.0}
          position={[0, -0.35, 0]}
          rotation={[0, 0, 0]}
          anchorY={spec.anchorY}
          scale={spec.scale}
        />
      )}

      {/* =====================================================================
          4 COMPACT ORBITING MEDIA CARDS (z-index 5 — ALWAYS BEHIND CENTER CHARACTER)
         ===================================================================== */}
      {currentPos === 3 && !isMaximized && (
        <>
          {/* ORBIT CARD 1: STREAM ARCHIVES (2x3 Grid) */}
          <group
            ref={(el) => {
              orbitCardRefs.current[0] = el
            }}
          >
            <Html
              position={[0, 0, 0]}
              center
              transform
              distanceFactor={6.2}
              zIndexRange={[1000, 0]}
              style={{ pointerEvents: 'auto' }}
            >
              <div
                ref={(el) => {
                  orbitDomRefs.current[0] = el
                }}
                onMouseEnter={() => setHoveredOrbit(true)}
                onMouseLeave={() => {
                  setHoveredOrbit(false)
                  setHoveredVideo(null)
                }}
                className="w-[220px] sm:w-[240px] rounded-2xl p-2.5 backdrop-blur-md select-none transition-opacity duration-150"
                style={glassCardStyle}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <p
                    className="font-display text-[9.5px] font-extrabold tracking-[0.18em] uppercase"
                    style={{ color: isDivine ? '#8F6210' : '#5CEEFF' }}
                  >
                    STREAM ARCHIVES
                  </p>
                  <span
                    className="inline-flex items-center gap-1 text-[8px] font-bold tracking-[0.14em] uppercase"
                    style={{ color: isDivine ? '#9A6B12' : '#5CEEFF' }}
                  >
                    <Radio className="h-2.5 w-2.5 animate-pulse" />
                    <span>{isLiveSynced ? 'LIVE' : 'SYNC'}</span>
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1">
                  {streamVideos.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onMouseEnter={() => setHoveredVideo(v)}
                      onMouseLeave={() => setHoveredVideo((p) => (p?.id === v.id ? null : p))}
                      onClick={() => setActiveVideo(v)}
                      className="group relative overflow-hidden rounded bg-black aspect-video"
                      title={v.title[lang]}
                    >
                      <img
                        src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`}
                        alt={v.title[lang]}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/10 transition-colors">
                        <Play className="h-2.5 w-2.5 text-white fill-white drop-shadow" />
                      </span>
                    </button>
                  ))}
                </div>

                <div className="mt-1.5 flex items-center justify-between text-[9px] opacity-80">
                  <span className="truncate max-w-[140px]" style={{ color: isDivine ? '#5C4028' : '#CBD6EA' }}>
                    {streamVideos[0] ? formatReleaseDate(streamVideos[0].published, lang) : 'YouTube'}
                  </span>
                  <button
                    type="button"
                    onClick={() => openCategoryDrawer('live')}
                    className="font-bold uppercase tracking-[0.12em] hover:underline"
                    style={{ color: isDivine ? '#8F6210' : '#5CEEFF' }}
                  >
                    {lang === 'id' ? 'Semua' : 'All'}
                  </button>
                </div>
              </div>
            </Html>
          </group>

          {/* ORBIT CARD 2: ORIGINAL / COVER SONGS */}
          <group
            ref={(el) => {
              orbitCardRefs.current[1] = el
            }}
          >
            {coverVideo && (
              <Html
                position={[0, 0, 0]}
                center
                transform
                distanceFactor={6.2}
                zIndexRange={[1000, 0]}
                style={{ pointerEvents: 'auto' }}
              >
                <div
                  ref={(el) => {
                    orbitDomRefs.current[1] = el
                  }}
                  className="transition-opacity duration-150"
                >
                  <button
                    type="button"
                    onMouseEnter={() => {
                      setHoveredOrbit(true)
                      setHoveredVideo(coverVideo)
                    }}
                    onMouseLeave={() => {
                      setHoveredOrbit(false)
                      setHoveredVideo(null)
                      setPreviewVideoId(null)
                    }}
                    onClick={() => setActiveVideo(coverVideo)}
                    className="group text-left w-[205px] sm:w-[225px] rounded-2xl p-2.5 backdrop-blur-md select-none"
                    style={glassCardStyle}
                  >
                    <p
                      className="font-display text-[9.5px] font-extrabold tracking-[0.18em] uppercase mb-1.5"
                      style={{ color: isDivine ? '#8F6210' : '#5CEEFF' }}
                    >
                      ORIGINAL & COVER SONGS
                    </p>
                    {renderVideoThumb(coverVideo)}
                    <p
                      className="mt-1.5 text-[10.5px] font-semibold line-clamp-1"
                      style={{ color: isDivine ? '#2A1C13' : '#F8FAFF' }}
                    >
                      {coverVideo.title[lang]}
                    </p>
                    <p
                      className="mt-0.5 flex items-center gap-1 text-[9px] opacity-80"
                      style={{ color: isDivine ? '#5C4028' : '#CBD6EA' }}
                    >
                      <Calendar className="h-2.5 w-2.5" />
                      <span>{formatReleaseDate(coverVideo.published, lang) || 'YouTube'}</span>
                    </p>
                  </button>
                </div>
              </Html>
            )}
          </group>

          {/* ORBIT CARD 3: MUSIC VIDEOS */}
          <group
            ref={(el) => {
              orbitCardRefs.current[2] = el
            }}
          >
            {musicVideo && (
              <Html
                position={[0, 0, 0]}
                center
                transform
                distanceFactor={6.2}
                zIndexRange={[1000, 0]}
                style={{ pointerEvents: 'auto' }}
              >
                <div
                  ref={(el) => {
                    orbitDomRefs.current[2] = el
                  }}
                  className="transition-opacity duration-150"
                >
                  <button
                    type="button"
                    onMouseEnter={() => {
                      setHoveredOrbit(true)
                      setHoveredVideo(musicVideo)
                    }}
                    onMouseLeave={() => {
                      setHoveredOrbit(false)
                      setHoveredVideo(null)
                      setPreviewVideoId(null)
                    }}
                    onClick={() => setActiveVideo(musicVideo)}
                    className="group text-left w-[205px] sm:w-[225px] rounded-2xl p-2.5 backdrop-blur-md select-none"
                    style={glassCardStyle}
                  >
                    <p
                      className="font-display text-[9.5px] font-extrabold tracking-[0.18em] uppercase mb-1.5"
                      style={{ color: isDivine ? '#8F6210' : '#5CEEFF' }}
                    >
                      MUSIC VIDEOS
                    </p>
                    {renderVideoThumb(musicVideo)}
                    <p
                      className="mt-1.5 text-[10.5px] font-semibold line-clamp-1"
                      style={{ color: isDivine ? '#2A1C13' : '#F8FAFF' }}
                    >
                      {musicVideo.title[lang]}
                    </p>
                    <p
                      className="mt-0.5 flex items-center gap-1 text-[9px] opacity-80"
                      style={{ color: isDivine ? '#5C4028' : '#CBD6EA' }}
                    >
                      <Calendar className="h-2.5 w-2.5" />
                      <span>{formatReleaseDate(musicVideo.published, lang) || 'YouTube'}</span>
                    </p>
                  </button>
                </div>
              </Html>
            )}
          </group>

          {/* ORBIT CARD 4: CLIPS & SHORTS (3 Vertical 9:16 Cards) */}
          <group
            ref={(el) => {
              orbitCardRefs.current[3] = el
            }}
          >
            <Html
              position={[0, 0, 0]}
              center
              transform
              distanceFactor={6.2}
              zIndexRange={[1000, 0]}
              style={{ pointerEvents: 'auto' }}
            >
              <div
                ref={(el) => {
                  orbitDomRefs.current[3] = el
                }}
                onMouseEnter={() => setHoveredOrbit(true)}
                onMouseLeave={() => {
                  setHoveredOrbit(false)
                  setHoveredVideo(null)
                }}
                className="w-[220px] sm:w-[240px] rounded-2xl p-2.5 backdrop-blur-md select-none transition-opacity duration-150"
                style={glassCardStyle}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <p
                    className="font-display text-[9.5px] font-extrabold tracking-[0.18em] uppercase"
                    style={{ color: isDivine ? '#8F6210' : '#5CEEFF' }}
                  >
                    CLIPS & SHORTS
                  </p>
                  <button
                    type="button"
                    onClick={() => openCategoryDrawer('shorts')}
                    className="text-[9px] font-bold uppercase tracking-[0.12em] hover:underline"
                    style={{ color: isDivine ? '#8F6210' : '#5CEEFF' }}
                  >
                    {lang === 'id' ? 'Semua' : 'All'}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1">
                  {shortVideos.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onMouseEnter={() => setHoveredVideo(v)}
                      onMouseLeave={() => setHoveredVideo((p) => (p?.id === v.id ? null : p))}
                      onClick={() => setActiveVideo(v)}
                      className="group relative overflow-hidden rounded-md bg-black aspect-[9/14]"
                      title={v.title[lang]}
                    >
                      <img
                        src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`}
                        alt={v.title[lang]}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/5 transition-colors">
                        <Play className="h-3 w-3 text-white fill-white drop-shadow" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </Html>
          </group>

          {/* UNIFIED NEAT LEFT VERTICAL MEDIA DOCK — All Category & YouTube Buttons Aligned for Easy Clicking */}
          <Html
            position={[-8.4, 0.05, 1.4]}
            center
            transform={false}
            zIndexRange={[1200, 1200]}
            style={{ pointerEvents: 'auto' }}
          >
            <div
              className="flex flex-col items-stretch gap-2 rounded-2xl p-2.5 shadow-2xl backdrop-blur-md select-none w-[154px]"
              style={{
                background: isDivine
                  ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.9), rgba(252, 236, 198, 0.84))'
                  : 'linear-gradient(145deg, rgba(16, 22, 42, 0.9), rgba(10, 14, 28, 0.86))',
                border: isDivine
                  ? '1px solid rgba(184, 131, 20, 0.42)'
                  : '1px solid rgba(92, 238, 255, 0.36)',
              }}
            >
              <button
                type="button"
                onClick={() => openCategoryDrawer('live')}
                className="rounded-lg px-3 py-1.5 text-left font-display text-[10.5px] font-bold tracking-[0.16em] uppercase transition-all hover:translate-x-0.5"
                style={{
                  background: isDivine ? 'rgba(184, 131, 20, 0.1)' : 'rgba(92, 238, 255, 0.09)',
                  color: isDivine ? '#7A520B' : '#7CEEFF',
                }}
              >
                {lang === 'id' ? 'Live Terbaru' : 'Latest Streams'}
              </button>
              <button
                type="button"
                onClick={() => openCategoryDrawer('cover')}
                className="rounded-lg px-3 py-1.5 text-left font-display text-[10.5px] font-bold tracking-[0.16em] uppercase transition-all hover:translate-x-0.5"
                style={{
                  background: isDivine ? 'rgba(184, 131, 20, 0.1)' : 'rgba(92, 238, 255, 0.09)',
                  color: isDivine ? '#7A520B' : '#7CEEFF',
                }}
              >
                {lang === 'id' ? 'Cover Lagu' : 'Cover Songs'}
              </button>
              <button
                type="button"
                onClick={() => openCategoryDrawer('shorts')}
                className="rounded-lg px-3 py-1.5 text-left font-display text-[10.5px] font-bold tracking-[0.16em] uppercase transition-all hover:translate-x-0.5"
                style={{
                  background: isDivine ? 'rgba(184, 131, 20, 0.1)' : 'rgba(92, 238, 255, 0.09)',
                  color: isDivine ? '#7A520B' : '#7CEEFF',
                }}
              >
                SHORTS
              </button>
              <button
                id="pos03-toggle-expand-btn"
                type="button"
                onClick={() => openCategoryDrawer('all')}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-left font-display text-[10.5px] font-bold tracking-[0.16em] uppercase transition-all hover:translate-x-0.5"
                style={{
                  background: isDivine ? 'rgba(184, 131, 20, 0.18)' : 'rgba(92, 238, 255, 0.16)',
                  color: isDivine ? '#5C3B06' : '#E0F7FF',
                }}
              >
                <Maximize2 className="h-3 w-3 shrink-0" />
                <span>{lang === 'id' ? `Semua (${allVideos.length})` : `All (${allVideos.length})`}</span>
              </button>

              <div
                className="h-px w-full my-0.5"
                style={{
                  background: isDivine ? 'rgba(184, 131, 20, 0.28)' : 'rgba(92, 238, 255, 0.24)',
                }}
              />

              {/* Go Watch YouTube Button */}
              <a
                id="pos03-go-watch-youtube-btn"
                href="https://www.youtube.com/@nephthyaanya"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Go Watch — Nephthya Anya YouTube Channel"
                className="inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 font-display text-[10.5px] font-extrabold tracking-[0.16em] uppercase transition-transform hover:scale-[1.03]"
                style={{
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.45)',
                  color: isDivine ? '#B91C1C' : '#FCA5A5',
                }}
              >
                <Youtube className="anim-youtube h-4 w-4 text-[#EF4444] shrink-0" />
                <span>YouTube</span>
              </a>
            </div>
          </Html>
        </>
      )}

      {/* =====================================================================
          MAXIMIZED FULL VIDEO LIST DRAWER (All Videos + Real-Time Dates + Previews)
         ===================================================================== */}
      {currentPos === 3 && isMaximized && (
        <Html position={[0, 0.1, 2.25]} center transform={false} style={{ pointerEvents: 'auto' }}>
          <div
            data-lenis-prevent
            onWheel={(e) => e.stopPropagation()}
            className="spatial-info-veil w-[95vw] max-w-[1160px] select-none space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4">
                {CATEGORIES.map((cat) => {
                  const active = videoFilter === cat.key
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setVideoFilter(cat.key)}
                      className={`text-xs tracking-[0.18em] uppercase transition-opacity ${
                        active ? 'opacity-100 font-bold' : 'opacity-60 hover:opacity-95'
                      }`}
                      style={{ color: active ? 'var(--realm-accent)' : 'var(--realm-ink)' }}
                    >
                      {cat[lang]}
                    </button>
                  )
                })}
              </div>

              <div className="flex items-center gap-3">
                <a
                  href="https://www.youtube.com/@nephthyaanya"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="editorial-cta p-2"
                  aria-label="Go Watch on YouTube"
                >
                  <Youtube className="anim-youtube h-4 w-4 text-[#EF4444]" />
                </a>
                <button
                  type="button"
                  onClick={() => setIsMaximized(false)}
                  className="editorial-cta text-[11px] py-1"
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>{lang === 'id' ? 'Kembali ke Orbit' : 'Back to Orbit'}</span>
                </button>
              </div>
            </div>

            <div className="hairline-rule w-full" />

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 max-h-[64vh] overflow-y-auto overscroll-contain pr-1">
              {filteredVideos.map((video) => {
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
                    className="group text-left transition-transform duration-300 hover:-translate-y-1"
                  >
                    {renderVideoThumb(video)}
                    <p className="borderless-body text-[11px] font-semibold mt-1.5 line-clamp-2 leading-snug">
                      {video.title[lang]}
                    </p>
                    {releaseDate && (
                      <p className="mt-1 inline-flex items-center gap-1 text-[10px] borderless-muted">
                        <Calendar className="h-2.5 w-2.5 shrink-0" />
                        <span>{releaseDate}</span>
                      </p>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </Html>
      )}
    </StationFocusGroup>
  )
}
