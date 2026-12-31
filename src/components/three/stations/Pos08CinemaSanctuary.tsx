import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Film, Maximize, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import * as THREE from 'three'
import { resolvePublicPath, useAppStore } from '../../../store/useAppStore'
import { StationFocusGroup } from './StationFocusGroup'

/**
 * Flanking Monumental Pillars for Pos 08 Cinema Sanctuary:
 * - Mode Divine: Warm sunlit golden limestone Egyptian columns with gilded halo rings.
 * - Mode Twilight: Dark obsidian basalt pillars with neon cyan & magenta energy bands.
 */
function CinemaFlankingPillars({ isDivine }: { isDivine: boolean }) {
  const ringRefs = useRef<Array<THREE.Mesh | null>>([])

  const pillars = useMemo(
    () => [
      { x: -11.4, z: -1.2, h: 15.5, r: 0.72 },
      { x: 11.4, z: -1.2, h: 15.5, r: 0.72 },
      { x: -16.2, z: -5.4, h: 18.0, r: 0.88 },
      { x: 16.2, z: -5.4, h: 18.0, r: 0.88 },
    ],
    []
  )

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    for (let i = 0; i < ringRefs.current.length; i++) {
      const m = ringRefs.current[i]
      if (!m) continue
      m.rotation.z = t * (i % 2 === 0 ? 0.35 : -0.35)
      m.position.y = 5.4 + Math.sin(t * 1.2 + i) * 0.35
    }
  })

  return (
    <group>
      {pillars.map((p, idx) => (
        <group key={`cinema-pillar-${idx}`} position={[p.x, -1.2, p.z]}>
          {/* Plinth Base */}
          <mesh position={[0, -p.h * 0.5 + 0.55, 0]}>
            <boxGeometry args={[p.r * 3.1, 1.1, p.r * 3.1]} />
            <meshStandardMaterial
              color={isDivine ? '#E2BD6B' : '#0C1020'}
              emissive={isDivine ? '#9A6B12' : '#00D4FF'}
              emissiveIntensity={isDivine ? 0.12 : 0.18}
              roughness={0.48}
              metalness={0.35}
            />
          </mesh>

          {/* Main Column Shaft */}
          <mesh>
            <cylinderGeometry args={[p.r * 0.88, p.r, p.h, 12]} />
            <meshStandardMaterial
              color={isDivine ? '#F2D694' : '#0A0D1A'}
              emissive={isDivine ? '#C6922C' : '#1E293B'}
              emissiveIntensity={isDivine ? 0.08 : 0.16}
              roughness={0.5}
              metalness={0.28}
            />
          </mesh>

          {/* Lotus / Neon Capital */}
          <mesh position={[0, p.h * 0.5 - 0.5, 0]}>
            <cylinderGeometry args={[p.r * 1.55, p.r * 0.9, 1.2, 12]} />
            <meshStandardMaterial
              color={isDivine ? '#F7DA7E' : '#141B34'}
              emissive={isDivine ? '#F6D365' : idx % 2 === 0 ? '#00E5FF' : '#FF4D94'}
              emissiveIntensity={isDivine ? 0.35 : 0.55}
              roughness={0.32}
              metalness={0.65}
            />
          </mesh>

          {/* Decorative Glowing Band Mid-Shaft */}
          <mesh position={[0, 1.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[p.r * 1.12, 0.075, 10, 32]} />
            <meshBasicMaterial
              color={isDivine ? '#FFE68A' : idx % 2 === 0 ? '#5CEEFF' : '#FF5CA8'}
              transparent
              opacity={0.85}
            />
          </mesh>

          {/* Floating Crown Halo Above Pillar */}
          <mesh
            ref={(el) => {
              ringRefs.current[idx] = el
            }}
            position={[0, 5.4, 0]}
            rotation={[Math.PI / 2.6, 0, 0]}
          >
            <torusGeometry args={[p.r * 1.75, 0.055, 10, 40]} />
            <meshBasicMaterial
              color={isDivine ? '#FFF0A8' : idx % 2 === 0 ? '#00E5FF' : '#FF4D94'}
              transparent
              opacity={0.72}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/**
 * Mode Divine: Gentle Falling Golden Starlight Rain around the Pos 08 Cinema Sanctuary
 */
function Pos08DivineStarfall() {
  const count = 90
  const pointsRef = useRef<THREE.Points>(null)
  const trailsRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const { positions, speeds, lengths } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const spd = new Float32Array(count)
    const len = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const u = ((i * 0.61803398875) % 1) * 2 - 1
      pos[i * 3] = u * 26
      pos[i * 3 + 1] = -8 + ((i * 13.7) % 28)
      pos[i * 3 + 2] = -6 - (i % 6) * 3.8
      spd[i] = 3.2 + (i % 5) * 0.9
      len[i] = 0.85 + (i % 4) * 0.22
    }
    return { positions: pos, speeds: spd, lengths: len }
  }, [])

  useFrame((_, rawDelta) => {
    const pts = pointsRef.current
    const trl = trailsRef.current
    if (!pts || !trl) return
    const dt = Math.min(rawDelta, 0.05)
    const attr = pts.geometry.getAttribute('position') as THREE.BufferAttribute
    const arr = attr.array as Float32Array

    for (let i = 0; i < count; i++) {
      let y = arr[i * 3 + 1] - speeds[i] * dt
      if (y < -10) y = 18
      arr[i * 3 + 1] = y

      const l = lengths[i]
      dummy.position.set(arr[i * 3], y + l * 0.5, arr[i * 3 + 2])
      dummy.scale.set(1, l, 1)
      dummy.updateMatrix()
      trl.setMatrixAt(i, dummy.matrix)
    }
    attr.needsUpdate = true
    trl.instanceMatrix.needsUpdate = true
  })

  return (
    <group>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#FFFFFF"
          size={0.28}
          transparent
          opacity={0.92}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
      <instancedMesh ref={trailsRef} args={[undefined, undefined, count]} frustumCulled={false}>
        <coneGeometry args={[0.04, 1.0, 4]} />
        <meshBasicMaterial
          color="#F6C84C"
          transparent
          opacity={0.65}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </instancedMesh>
    </group>
  )
}

/**
 * Mode Twilight: Dramatic Falling Neon Meteors streaking behind & beside the Pos 08 Cinema Screen
 */
function Pos08TwilightMeteors() {
  const refs = useRef<Array<THREE.Group | null>>([])

  const meteors = useMemo(() => {
    const downAxis = new THREE.Vector3(0, -1, 0)
    const dirVec = new THREE.Vector3()
    const palette = ['#FF5CA8', '#6CF2FF', '#C084FC', '#F4F8FF']

    return Array.from({ length: 44 }, (_, i) => {
      const side = i % 2 === 0 ? 1 : -1
      const startX = side * (10 + (i % 7) * 3.8)
      const startY = 12 + (i % 6) * 2.6
      const startZ = -6 - (i % 6) * 4.2
      const vx = -side * (12 + (i % 4) * 3.5)
      const vy = -(16 + (i % 5) * 2.4)
      const vz = -(6 + (i % 4) * 3.0)

      dirVec.set(vx, vy, vz).normalize()
      const quat = new THREE.Quaternion().setFromUnitVectors(downAxis, dirVec)

      return {
        startX,
        startY,
        startZ,
        vx,
        vy,
        vz,
        quat,
        speed: 0.36 + (i % 5) * 0.1,
        phase: (i * 0.23) % 1.25,
        length: 3.6 + (i % 4) * 1.1,
        color: palette[i % palette.length],
      }
    })
  }, [])

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    for (let i = 0; i < meteors.length; i++) {
      const grp = refs.current[i]
      if (!grp) continue
      const m = meteors[i]
      const cycle = (t * m.speed + m.phase) % 1.25
      if (cycle > 1.0) {
        grp.visible = false
        continue
      }
      grp.visible = true
      grp.position.set(
        m.startX + m.vx * cycle,
        m.startY + m.vy * cycle,
        m.startZ + m.vz * cycle
      )
      const s = Math.sin(cycle * Math.PI)
      grp.scale.set(1, Math.max(0.14, s), 1)
    }
  })

  return (
    <group>
      {meteors.map((m, idx) => (
        <group
          key={`pos08-meteor-${idx}`}
          ref={(el) => {
            refs.current[idx] = el
          }}
          quaternion={m.quat}
        >
          <mesh position={[0, -m.length * 0.5, 0]}>
            <sphereGeometry args={[0.14, 8, 8]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.012, 0.095, m.length, 6]} />
            <meshBasicMaterial
              color={m.color}
              transparent
              opacity={0.88}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/**
 * POS 08 — Solar Cinema Sanctuary (Divine) / Eclipse Cinema Abyss (Twilight)
 * - Giant cinema video stage slightly ahead of the viewer featuring "Divine Anime Animasi".
 * - Mode Divine: Monumental golden Egyptian pillars + gentle falling starlight rain.
 * - Mode Twilight: Obsidian neon pillars + dramatic multi-directional falling meteors.
 */
export function Pos08CinemaSanctuary() {
  const activeRealm = useAppStore((s) => s.activeRealm)
  const currentPos = useAppStore((s) => s.currentPos)
  const lang = useAppStore((s) => s.lang)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [isPlaying, setIsPlaying] = useState(true)
  const [isMuted, setIsMuted] = useState(true)

  const isDivine = activeRealm === 'divine'
  const videoSrc = useMemo(() => resolvePublicPath('assets/shared/divine_animation.mp4'), [])

  // Auto-play muted when arriving at Pos 08, pause cleanly when leaving Pos 08
  useEffect(() => {
    const vid = videoRef.current
    if (!vid) return
    if (currentPos === 8) {
      vid
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false))
    } else {
      vid.pause()
      setIsPlaying(false)
    }
  }, [currentPos])

  const togglePlay = () => {
    const vid = videoRef.current
    if (!vid) return
    if (vid.paused) {
      void vid.play().then(() => setIsPlaying(true))
    } else {
      vid.pause()
      setIsPlaying(false)
    }
  }

  const toggleMute = () => {
    const vid = videoRef.current
    if (!vid) return
    vid.muted = !vid.muted
    setIsMuted(vid.muted)
  }

  const openFullscreen = () => {
    const vid = videoRef.current
    if (!vid) return
    if (vid.requestFullscreen) {
      void vid.requestFullscreen()
    }
  }

  return (
    <StationFocusGroup index={8}>
      {/* Flanking Monumental Realm Pillars */}
      <CinemaFlankingPillars isDivine={isDivine} />

      {/* Realm-Specific Atmospheric Sky Decorations */}
      {isDivine ? <Pos08DivineStarfall /> : <Pos08TwilightMeteors />}

      {/* Giant Cinema Screen Slightly Ahead of Viewer */}
      {currentPos === 8 && (
        <Html position={[0, 0.15, 0]} center transform={false} style={{ pointerEvents: 'auto' }}>
          <div className="w-[88vw] max-w-[940px] select-none space-y-3">
            {/* Cinema Title Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="space-y-0.5">
                <p
                  className="font-display text-[10px] font-extrabold tracking-[0.26em] uppercase flex items-center gap-2"
                  style={{ color: isDivine ? '#9A6B12' : '#5CEEFF' }}
                >
                  <Film className="h-3.5 w-3.5" />
                  <span>
                    {isDivine
                      ? 'POS 08 · SOLAR CINEMA SANCTUARY'
                      : 'POS 08 · ECLIPSE CINEMA ABYSS'}
                  </span>
                </p>
                <h2
                  className="font-display text-xl sm:text-2xl font-bold tracking-wide"
                  style={{ color: isDivine ? '#2A1C13' : '#F8FAFF' }}
                >
                  Divine Anime Animasi
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="editorial-cta text-[10.5px] py-1.5 px-3"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>
                    {isPlaying
                      ? lang === 'id'
                        ? 'Jeda'
                        : 'Pause'
                      : lang === 'id'
                        ? 'Putar'
                        : 'Play'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  className="editorial-cta text-[10.5px] py-1.5 px-3"
                >
                  {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  <span>
                    {isMuted
                      ? lang === 'id'
                        ? 'Suara Mati'
                        : 'Muted'
                      : lang === 'id'
                        ? 'Suara Aktif'
                        : 'Sound On'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={openFullscreen}
                  aria-label="Fullscreen"
                  className="editorial-cta p-1.5"
                >
                  <Maximize className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Giant Glowing Cinema Frame */}
            <div
              className="relative overflow-hidden rounded-2xl p-2 shadow-2xl backdrop-blur-md"
              style={{
                background: isDivine
                  ? 'linear-gradient(145deg, rgba(255, 249, 232, 0.92), rgba(246, 211, 101, 0.35))'
                  : 'linear-gradient(145deg, rgba(14, 20, 42, 0.94), rgba(0, 229, 255, 0.16))',
                border: isDivine
                  ? '2px solid rgba(212, 175, 55, 0.65)'
                  : '2px solid rgba(92, 238, 255, 0.58)',
                boxShadow: isDivine
                  ? '0 24px 70px -12px rgba(184, 131, 20, 0.42), 0 0 42px rgba(246, 211, 101, 0.3)'
                  : '0 24px 70px -12px rgba(0, 0, 0, 0.8), 0 0 48px rgba(0, 229, 255, 0.28)',
              }}
            >
              <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
                <video
                  ref={videoRef}
                  src={videoSrc}
                  playsInline
                  loop
                  muted={isMuted}
                  controls
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  className="h-full w-full object-contain bg-black"
                />
              </div>
            </div>
          </div>
        </Html>
      )}
    </StationFocusGroup>
  )
}
