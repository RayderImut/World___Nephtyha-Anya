import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Play } from 'lucide-react'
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

/**
 * POS 03 — Media Showcase
 * Divine  : Golden Media Vortex
 * Twilight: Cyber Media Vortex
 * - 6 Curved 3D Kinetic Marquee Blades carrying 12 YouTube videos from videos.json
 * - Continuous orbital rotation with automatic Hover Slow-Mo
 * - Category filter (All, Live, Cover, Shorts) + Click to open VideoModal
 * - Dynamic transparent 3D CGI CharacterDepthPlane (pos03_pose.webp)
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
  const vortexRef = useRef<THREE.Group>(null)
  const orbitAngleRef = useRef(0)

  const isDivine = activeRealm === 'divine'
  const spec = REALM_ASSETS[activeRealm].pos03_pose

  const filteredVideos = useMemo(() => {
    const list = videosData?.videos ?? []
    if (videoFilter === 'all') return list
    return list.filter((v) => v.category === videoFilter)
  }, [videosData, videoFilter])

  // Distribute into 6 curved kinetic blades (2 videos per blade when viewing All)
  const blades = useMemo(() => {
    const result: VideoItem[][] = [[], [], [], [], [], []]
    filteredVideos.forEach((v, idx) => {
      result[idx % 6].push(v)
    })
    return result
  }, [filteredVideos])

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    // Hover Slow-Mo: slows orbital vortex cleanly when inspecting a video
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

      {/* Dynamic Full-Body Transparent Character on Right Flank */}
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

      {/* Interactive Media Vortex Controls & 12-Video Kinetic Deck */}
      {currentPos === 3 && (
        <Html position={[-1.4, 0.25, 1.2]} center transform={false} style={{ pointerEvents: 'auto' }}>
          <div
            className="spatial-info-veil w-[88vw] max-w-[780px] select-none space-y-4"
            onMouseEnter={() => setHoveredBlade(true)}
            onMouseLeave={() => {
              setHoveredBlade(false)
              setHoveredVideo(null)
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <p className="borderless-eyebrow">
                  POS 03 · {isDivine ? 'GOLDEN MEDIA VORTEX' : 'CYBER MEDIA VORTEX'}
                </p>
                <h2 className="borderless-heading text-2xl sm:text-3xl font-bold mt-1">
                  {lang === 'id' ? 'Livestream, Cover & Sorotan' : 'Streams, Covers & Highlights'}
                </h2>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-4">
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
              </div>
            </div>

            <div className="hairline-rule w-full" />

            {/* 6-Blade Kinetic Video Grid (12 Videos) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 max-h-[48vh] overflow-y-auto pr-1">
              {filteredVideos.map((video) => {
                const isHovered = hoveredVideo?.id === video.id
                return (
                  <button
                    key={video.id}
                    type="button"
                    onMouseEnter={() => setHoveredVideo(video)}
                    onMouseLeave={() => setHoveredVideo(null)}
                    onClick={() => setActiveVideo(video)}
                    className={`group text-left transition-transform duration-300 ${
                      isHovered ? '-translate-y-1 scale-[1.03]' : ''
                    } ${!isDivine ? 'hover-micro-glitch' : ''}`}
                  >
                    <div
                      className="relative aspect-video w-full overflow-hidden rounded-lg"
                      style={{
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
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                      <span
                        className="absolute top-1.5 left-1.5 text-[9px] font-semibold tracking-[0.18em] uppercase px-1.5 py-0.5"
                        style={{
                          background: isDivine ? 'rgba(255,244,235,0.88)' : 'rgba(5,4,10,0.82)',
                          color: isDivine ? '#2C1E16' : '#00F0FF',
                        }}
                      >
                        {video.badge[lang]}
                      </span>
                      <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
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
                    </div>
                    <p className="borderless-body text-[11px] font-semibold mt-1.5 line-clamp-2 leading-snug">
                      {video.title[lang]}
                    </p>
                    <p className="borderless-muted text-[10px] mt-0.5">{video.meta}</p>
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
