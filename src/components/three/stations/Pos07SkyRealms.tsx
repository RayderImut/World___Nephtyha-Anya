import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import {
  AlertTriangle,
  ArrowDown,
  Crown,
  Dumbbell,
  ExternalLink,
  Gamepad2,
  Plane,
  Sparkles,
} from 'lucide-react'
import * as THREE from 'three'
import { useAppStore } from '../../../store/useAppStore'
import { resolveTexture } from '../../../utils/AssetRegistry'

export const POS07_SKY_ALTITUDE = 68

interface DangerPhotoSpec {
  id: string
  path: string
  slotIndex: number
  title: { en: string; id: string }
  subtitle: { en: string; id: string }
  caption: { en: string; id: string }
}

const DANGER_PHOTOS: DangerPhotoSpec[] = [
  {
    id: 'danger-01',
    path: '/assets/shared/danger_zone/danger_01.webp',
    slotIndex: 901,
    title: { en: 'FORBIDDEN ECLIPSE ARCHIVE', id: 'ARSIP GERHANA TERLARANG' },
    subtitle: { en: 'SEALED MEMORY · CLASS Ω', id: 'MEMORI TERSEGEL · KELAS Ω' },
    caption: {
      en: 'A forbidden crimson silhouette captured beyond the outer boundary of Nephthya Anya’s spatial realm.',
      id: 'Siluet merah terlarang yang tertangkap di luar batas terjauh dunia spasial Nephthya Anya.',
    },
  },
  {
    id: 'danger-02',
    path: '/assets/shared/danger_zone/danger_02.webp',
    slotIndex: 902,
    title: { en: "THE UNSEALED PHARAOH'S GAZE", id: 'TATAPAN FIRAUN YANG TERBUKA' },
    subtitle: { en: 'HIGH-VOLTAGE ANOMALY · 02', id: 'ANOMALI TEGANGAN TINGGI · 02' },
    caption: {
      en: 'Ancient solar eyes awakened inside the restricted upper vault — gazing straight through the observer.',
      id: 'Mata surya kuno yang terbangun di ruang brankas atas — menatap langsung menembus pengunjung.',
    },
  },
  {
    id: 'danger-03',
    path: '/assets/shared/danger_zone/danger_03.webp',
    slotIndex: 903,
    title: { en: 'NEON CORRUPTION: ZERO HOUR', id: 'KORUPSI NEON: DETIK NOL' },
    subtitle: { en: 'CRITICAL BREACH · 03', id: 'PELANGGARAN KRITIS · 03' },
    caption: {
      en: 'The exact instant Divine radiance collided with Twilight obsidian lightning at maximum resonance.',
      id: 'Momen tepat ketika cahaya Divine bertabrakan dengan petir obsidian Twilight pada resonansi puncak.',
    },
  },
  {
    id: 'danger-04',
    path: '/assets/shared/danger_zone/danger_04.webp',
    slotIndex: 904,
    title: { en: 'SHATTERED CROWN OF NEPHTHYS', id: 'MAHKOTA PECAH SANG NEPHTHYS' },
    subtitle: { en: 'RESTRICTED RELIC · 04', id: 'RELIK TERBATAS · 04' },
    caption: {
      en: 'Fragments of an ancient golden diadem suspended in zero-gravity above the Offering Altar.',
      id: 'Pecahan mahkota emas kuno yang melayang tanpa gravitasi tinggi di atas Altar Persembahan.',
    },
  },
  {
    id: 'danger-05',
    path: '/assets/shared/danger_zone/danger_05.webp',
    slotIndex: 905,
    title: { en: 'BEYOND THE VEIL OF ETERNITY', id: 'DI BALIK TIRAI KEABADIAN' },
    subtitle: { en: 'FINAL CLEARANCE · 05', id: 'IZIN TINGKAT AKHIR · 05' },
    caption: {
      en: 'The deepest secret of UVER ID’s Egyptian Goddess — reserved only for those brave enough to ascend.',
      id: 'Rahasia terdalam sang Dewi Mesir UVER ID — hanya untuk mereka yang cukup berani melesat ke puncak.',
    },
  },
]

/**
 * Vertical rocket speed-streaks rushing downward during ascent/descent between Pos 07 and y = +68.
 */
function RocketAscentStreaks({ active, isDanger }: { active: boolean; isDanger: boolean }) {
  const streaksRef = useRef<THREE.Group>(null)

  const streaks = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => {
        const angle = (i / 42) * Math.PI * 2
        const r = 6.5 + (i % 6) * 2.4
        return {
          x: Math.cos(angle) * r,
          y: 6 + ((i * 5.3) % 58),
          z: Math.sin(angle) * r - 4,
          len: 3.5 + (i % 4) * 1.6,
          speed: 24 + (i % 5) * 6,
          color: isDanger
            ? i % 2 === 0
              ? '#FF4D6D'
              : '#FBBF24'
            : i % 2 === 0
              ? '#5CEEFF'
              : '#F6D365',
        }
      }),
    [isDanger]
  )

  useFrame((_, rawDelta) => {
    if (!active || !streaksRef.current) return
    const dt = Math.min(rawDelta, 0.05)
    const children = streaksRef.current.children
    for (let i = 0; i < children.length; i++) {
      const m = children[i]
      m.position.y -= streaks[i].speed * dt
      if (m.position.y < 2) {
        m.position.y = 66
      }
    }
  })

  if (!active) return null

  return (
    <group ref={streaksRef}>
      {streaks.map((s, idx) => (
        <mesh key={`streak-${idx}`} position={[s.x, s.y, s.z]}>
          <cylinderGeometry args={[0.025, 0.025, s.len, 6]} />
          <meshBasicMaterial
            color={s.color}
            transparent
            opacity={0.72}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  )
}

/**
 * Single Huge 3D Framed Photo inside the Danger Zone Sky Vault.
 */
function DangerZonePhotoFrame({
  item,
  index,
  total,
}: {
  item: DangerPhotoSpec
  index: number
  total: number
}) {
  const lang = useAppStore((s) => s.lang)
  const setLightboxItem = useAppStore((s) => s.setLightboxItem)
  const [hovered, setHovered] = useState(false)
  const groupRef = useRef<THREE.Group>(null)

  const texture = useMemo(
    () =>
      resolveTexture(
        item.path,
        'twilight',
        'character',
        item.title.en,
        item.subtitle.en,
        item.slotIndex
      ),
    [item]
  )

  // Arrange 5 huge photos in a wide, gently curved gallery arc directly in front of the viewer
  const centerIdx = (total - 1) / 2
  const offset = index - centerIdx
  const angle = offset * 0.28 // -0.56 .. +0.56 rad
  const arcRadius = 21.5
  const baseX = Math.sin(angle) * arcRadius
  const baseZ = -Math.cos(angle) * arcRadius + 8.5

  useFrame((_, rawDelta) => {
    if (!groupRef.current) return
    const dt = Math.min(rawDelta, 0.05)
    const targetScale = hovered ? 1.07 : 1.0
    const nextScale = THREE.MathUtils.damp(groupRef.current.scale.x, targetScale, 7, dt)
    groupRef.current.scale.setScalar(nextScale)
  })

  return (
    <group
      ref={groupRef}
      position={[baseX, 0.3, baseZ]}
      rotation={[0, -angle, 0]}
    >
      {/* Glowing Crimson-Gold Frame Backing */}
      <mesh position={[0, 0, -0.08]}>
        <planeGeometry args={[5.55, 7.15]} />
        <meshBasicMaterial
          color={hovered ? '#FF4D6D' : '#991B1B'}
          transparent
          opacity={hovered ? 0.85 : 0.45}
        />
      </mesh>

      {/* Huge Photo Surface */}
      <mesh
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          setHovered(false)
          document.body.style.cursor = 'auto'
        }}
        onClick={(e) => {
          e.stopPropagation()
          setLightboxItem({
            title: item.title[lang],
            subtitle: item.subtitle[lang],
            caption: item.caption[lang],
            assetPath: item.path,
            realm: 'twilight',
            variant: 'character',
            slotIndex: item.slotIndex,
          })
        }}
      >
        <planeGeometry args={[5.25, 6.85]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>

      {/* Captivating Floating Title & Subtitle Beneath Each Huge Photo */}
      <Html
        transform
        distanceFactor={10.5}
        position={[0, -4.35, 0.15]}
        style={{ pointerEvents: 'none' }}
      >
        <div className="w-[300px] text-center select-none space-y-1">
          <p className="font-display text-[10px] font-bold tracking-[0.26em] uppercase text-[#FF4D6D]">
            {item.subtitle[lang]}
          </p>
          <h3 className="font-display text-base font-extrabold tracking-[0.12em] uppercase text-[#FFF1F4] drop-shadow-[0_2px_10px_rgba(255,77,109,0.55)]">
            {item.title[lang]}
          </h3>
        </div>
      </Html>
    </group>
  )
}

/**
 * Animated Looping Chess Match Preview for the WebChess Card inside the Floating 3D Showcase.
 * Smoothly plays a classic Ruy Lopez opening sequence move-by-move on a crisp 8x8 board.
 */
interface ChessPieceState {
  id: string
  glyph: string
  color: 'w' | 'b'
  r: number
  c: number
}

const INITIAL_CHESS_PIECES: ChessPieceState[] = [
  { id: 'br1', glyph: '♜', color: 'b', r: 0, c: 0 },
  { id: 'bn1', glyph: '♞', color: 'b', r: 0, c: 1 },
  { id: 'bb1', glyph: '♝', color: 'b', r: 0, c: 2 },
  { id: 'bq', glyph: '♛', color: 'b', r: 0, c: 3 },
  { id: 'bk', glyph: '♚', color: 'b', r: 0, c: 4 },
  { id: 'bb2', glyph: '♝', color: 'b', r: 0, c: 5 },
  { id: 'bn2', glyph: '♞', color: 'b', r: 0, c: 6 },
  { id: 'br2', glyph: '♜', color: 'b', r: 0, c: 7 },
  { id: 'bp0', glyph: '♟', color: 'b', r: 1, c: 0 },
  { id: 'bp2', glyph: '♟', color: 'b', r: 1, c: 2 },
  { id: 'bp3', glyph: '♟', color: 'b', r: 1, c: 3 },
  { id: 'bp4', glyph: '♟', color: 'b', r: 1, c: 4 },
  { id: 'bp5', glyph: '♟', color: 'b', r: 1, c: 5 },
  { id: 'bp6', glyph: '♟', color: 'b', r: 1, c: 6 },
  { id: 'wp2', glyph: '♙', color: 'w', r: 6, c: 2 },
  { id: 'wp3', glyph: '♙', color: 'w', r: 6, c: 3 },
  { id: 'wp4', glyph: '♙', color: 'w', r: 6, c: 4 },
  { id: 'wp5', glyph: '♙', color: 'w', r: 6, c: 5 },
  { id: 'wp6', glyph: '♙', color: 'w', r: 6, c: 6 },
  { id: 'wr1', glyph: '♖', color: 'w', r: 7, c: 0 },
  { id: 'wn1', glyph: '♘', color: 'w', r: 7, c: 1 },
  { id: 'wb1', glyph: '♗', color: 'w', r: 7, c: 2 },
  { id: 'wq', glyph: '♕', color: 'w', r: 7, c: 3 },
  { id: 'wk', glyph: '♔', color: 'w', r: 7, c: 4 },
  { id: 'wb2', glyph: '♗', color: 'w', r: 7, c: 5 },
  { id: 'wn2', glyph: '♘', color: 'w', r: 7, c: 6 },
  { id: 'wr2', glyph: '♖', color: 'w', r: 7, c: 7 },
]

const CHESS_MOVES: Array<{ id: string; toR: number; toC: number; label: string }> = [
  { id: 'wp4', toR: 4, toC: 4, label: '1. e4' },
  { id: 'bp4', toR: 3, toC: 4, label: '1... e5' },
  { id: 'wn2', toR: 5, toC: 5, label: '2. Nf3' },
  { id: 'bn1', toR: 2, toC: 2, label: '2... Nc6' },
  { id: 'wb2', toR: 3, toC: 1, label: '3. Bb5' },
  { id: 'bp0', toR: 2, toC: 0, label: '3... a6' },
  { id: 'wb2', toR: 4, toC: 0, label: '4. Ba4' },
  { id: 'bn2', toR: 2, toC: 5, label: '4... Nf6' },
  { id: 'wk', toR: 7, toC: 6, label: '5. O-O' },
  { id: 'wr2', toR: 7, toC: 5, label: '5. O-O' },
]

function AnimatedChessPreview() {
  const [step, setStep] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => {
      setStep((s) => (s + 1) % (CHESS_MOVES.length + 2))
    }, 850)
    return () => window.clearInterval(id)
  }, [])

  const { pieces, activeSq, moveLabel } = useMemo(() => {
    const map = new Map(INITIAL_CHESS_PIECES.map((p) => [p.id, { ...p }]))
    let lastSq: string | null = null
    let label = 'Start'
    const appliedCount = Math.min(step, CHESS_MOVES.length)
    for (let i = 0; i < appliedCount; i++) {
      const m = CHESS_MOVES[i]
      const target = map.get(m.id)
      if (target) {
        target.r = m.toR
        target.c = m.toC
        lastSq = `${m.toR}-${m.toC}`
        label = m.label
      }
    }
    return { pieces: Array.from(map.values()), activeSq: lastSq, moveLabel: label }
  }, [step])

  return (
    <div className="relative h-full w-full flex items-center justify-center bg-gradient-to-br from-[#0B1324] via-[#132442] to-[#0B162C] overflow-hidden">
      <div className="relative h-[84%] aspect-square rounded-md overflow-hidden border border-[#60A5FA]/40 shadow-[0_0_24px_rgba(96,165,250,0.3)]">
        {/* 8x8 Board Grid */}
        <div className="grid grid-cols-8 grid-rows-8 h-full w-full">
          {Array.from({ length: 64 }, (_, idx) => {
            const r = Math.floor(idx / 8)
            const c = idx % 8
            const isLight = (r + c) % 2 === 0
            const isActive = activeSq === `${r}-${c}`
            return (
              <div
                key={idx}
                style={{
                  background: isActive
                    ? 'rgba(96, 165, 250, 0.72)'
                    : isLight
                      ? '#DCE6F5'
                      : '#263D5E',
                }}
              />
            )
          })}
        </div>

        {/* Smoothly Gliding Chess Pieces */}
        {pieces.map((p) => (
          <span
            key={p.id}
            className="pointer-events-none absolute flex items-center justify-center text-[13px] leading-none transition-all duration-500 ease-in-out"
            style={{
              width: '12.5%',
              height: '12.5%',
              left: `${p.c * 12.5}%`,
              top: `${p.r * 12.5}%`,
              color: p.color === 'w' ? '#FFFFFF' : '#0B1020',
              textShadow:
                p.color === 'w'
                  ? '0 1px 3px rgba(0,0,0,0.9)'
                  : '0 0 4px rgba(147,197,253,0.9)',
            }}
          >
            {p.glyph}
          </span>
        ))}
      </div>

      {/* Live Match Move Indicator */}
      <span className="absolute bottom-2 right-2 rounded-full bg-black/65 px-2 py-0.5 text-[8.5px] font-bold tracking-[0.14em] uppercase text-[#93C5FD] border border-[#60A5FA]/35">
        ♟ {moveLabel}
      </span>
    </div>
  )
}

interface RayderSiteSpec {
  id: string
  name: string
  tag: { en: string; id: string }
  description: { en: string; id: string }
  url: string
  previewMode: 'scroll_iframe' | 'chess_match' | 'static_prototype'
  statusLabel?: { en: string; id: string }
  accent: string
  gradient: string
  icon: 'gym' | 'chess' | 'anya' | 'joyride'
}

const RAYDER_SKY_SITES: RayderSiteSpec[] = [
  {
    id: 'gymcalc',
    name: 'GymCalc',
    tag: { en: 'Fitness & Health Web App', id: 'Aplikasi Web Kebugaran' },
    description: {
      en: 'Interactive fitness & health calculator to track calories, BMI, body metrics, and daily workout targets cleanly.',
      id: 'Kalkulator kebugaran & kesehatan interaktif untuk menghitung kalori, BMI, metrik tubuh, dan target latihan harian.',
    },
    url: 'https://rayderimut.github.io/GymCalc/',
    previewMode: 'scroll_iframe',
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
    previewMode: 'chess_match',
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
    previewMode: 'scroll_iframe',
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
    previewMode: 'static_prototype',
    statusLabel: { en: 'Prototype Preview', id: 'Pratinjau Prototipe' },
    accent: '#F472B6',
    gradient: 'linear-gradient(135deg, #2B103A 0%, #7E2268 52%, #F472B6 100%)',
    icon: 'joyride',
  },
]

function AnimatedSiteCardPreview({ site }: { site: RayderSiteSpec }) {
  return (
    <div
      className="relative aspect-[16/10] w-full overflow-hidden rounded-xl"
      style={{ background: site.gradient }}
    >
      {/* Subtle Mock Browser Top Bar */}
      <div className="relative z-20 flex items-center justify-between px-3 py-1 bg-black/45 backdrop-blur-sm">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-white/70" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/45" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
        </div>
        <span className="text-[8.5px] font-semibold tracking-[0.2em] uppercase text-white/90">
          {site.name}
        </span>
      </div>

      {/* Preview Body */}
      <div className="relative h-[calc(100%-22px)] w-full overflow-hidden">
        {site.previewMode === 'scroll_iframe' && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden bg-black/20">
            <div className="anim-site-scroll-loop origin-top-left">
              <iframe
                src={site.url}
                title={`${site.name} scrolling preview`}
                loading="lazy"
                sandbox="allow-scripts allow-same-origin"
                className="h-[1450px] w-[1240px] origin-top-left border-0"
                style={{ transform: 'scale(0.21)' }}
              />
            </div>
          </div>
        )}

        {site.previewMode === 'chess_match' && <AnimatedChessPreview />}

        {site.previewMode === 'static_prototype' && (
          <div className="relative flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-2xl shadow-lg"
              style={{
                background: 'rgba(255, 255, 255, 0.16)',
                border: '1px solid rgba(255, 255, 255, 0.35)',
                color: '#FFFFFF',
              }}
            >
              {site.icon === 'gym' && <Dumbbell className="h-5 w-5" />}
              {site.icon === 'chess' && <Crown className="h-5 w-5" />}
              {site.icon === 'anya' && <Sparkles className="h-5 w-5" />}
              {site.icon === 'joyride' && <Plane className="h-5 w-5" />}
            </div>
            <p className="font-display text-xs font-bold tracking-[0.18em] uppercase text-white">
              {site.name}
            </p>
            {site.statusLabel && (
              <span className="rounded-full bg-black/40 px-2.5 py-0.5 text-[8.5px] font-semibold tracking-[0.16em] uppercase text-white/90">
                {site.statusLabel.id}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * High-Altitude 3D Sky Realms mounted at y = +68 directly above Pos 07:
 * 1. Danger Zone Vault ('danger_zone') — 5 Huge lined-up 3D photos with dramatic titles
 * 2. Rayder Imut Floating 3D Showcase ('rayder_showcase') — 4 floating animated website cards
 */
export function Pos07SkyRealms() {
  const pos07SkyView = useAppStore((s) => s.pos07SkyView)
  const setPos07SkyView = useAppStore((s) => s.setPos07SkyView)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)

  const vaultRingRef = useRef<THREE.Mesh>(null)
  const showcaseRingRef = useRef<THREE.Mesh>(null)
  const isDivine = activeRealm === 'divine'

  useEffect(() => {
    if (!pos07SkyView) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPos07SkyView(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pos07SkyView, setPos07SkyView])

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    if (vaultRingRef.current) {
      vaultRingRef.current.rotation.z = t * 0.12
    }
    if (showcaseRingRef.current) {
      showcaseRingRef.current.rotation.y = t * 0.16
    }
  })

  return (
    <group>
      {/* Rocket Launch Speed-Streaks along the vertical shaft */}
      <RocketAscentStreaks active={pos07SkyView !== null} isDanger={pos07SkyView === 'danger_zone'} />

      {/* =====================================================================
          SKY REALM A: DANGER ZONE 3D VAULT (5 HUGE LINED-UP PHOTOS)
         ===================================================================== */}
      {pos07SkyView === 'danger_zone' && (
        <group position={[0, POS07_SKY_ALTITUDE, 0]}>
          {/* Dark Crimson-Obsidian Atmospheric Sky Chamber Shell */}
          <mesh>
            <sphereGeometry args={[48, 28, 20]} />
            <meshBasicMaterial color="#12050B" side={THREE.BackSide} />
          </mesh>

          {/* Monumental Rotating Hazard Halo Behind the 5 Photos */}
          <mesh ref={vaultRingRef} position={[0, 1.2, -16]}>
            <torusGeometry args={[14.5, 0.12, 16, 84]} />
            <meshBasicMaterial color="#FF4D6D" transparent opacity={0.55} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.6, -4]}>
            <ringGeometry args={[12, 19, 72]} />
            <meshBasicMaterial color="#DC2626" transparent opacity={0.22} side={THREE.DoubleSide} />
          </mesh>

          {/* 5 HUGE Lined-Up 3D Photos with Captivating Titles */}
          {DANGER_PHOTOS.map((item, idx) => (
            <DangerZonePhotoFrame
              key={item.id}
              item={item}
              index={idx}
              total={DANGER_PHOTOS.length}
            />
          ))}

          {/* Floating Header & Return Descent Control */}
          <Html position={[0, 5.4, -7.5]} center transform={false} style={{ pointerEvents: 'auto' }}>
            <div className="flex flex-col items-center gap-2.5 select-none text-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#2A0B16]/90 px-4 py-1.5 border border-[#FF4D6D]/60 shadow-[0_0_24px_rgba(255,77,109,0.45)]">
                <AlertTriangle className="h-4 w-4 text-[#FF4D6D] animate-pulse" />
                <span className="font-display text-xs font-extrabold tracking-[0.26em] uppercase text-[#FFF1F4]">
                  DANGER ZONE · {lang === 'id' ? 'RUANG ARSIP TERLARANG' : 'FORBIDDEN VAULT'}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[11px] tracking-[0.16em] uppercase text-[#F8B4C4]">
                  {lang === 'id'
                    ? 'Seret kiri / kanan untuk menoleh · Klik foto untuk memperbesar'
                    : 'Drag left / right to pan · Click any photo to enlarge'}
                </span>
                <button
                  type="button"
                  onClick={() => setPos07SkyView(null)}
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold tracking-[0.16em] uppercase bg-[#FF4D6D] text-white hover:bg-[#F43F5E] transition-colors shadow-lg"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                  <span>{lang === 'id' ? 'Turun ke Pos 07' : 'Descend to Pos 07'}</span>
                </button>
              </div>
            </div>
          </Html>
        </group>
      )}

      {/* =====================================================================
          SKY REALM B: RAYDER IMUT FLOATING 3D DEVELOPER SHOWCASE WORLD
         ===================================================================== */}
      {pos07SkyView === 'rayder_showcase' && (
        <group position={[0, POS07_SKY_ALTITUDE, 0]}>
          {/* Floating 3D Celestial Halo Ring Framing the Showcase in the Active Realm's Sky */}
          <mesh ref={showcaseRingRef} position={[0, 0.5, -9]} rotation={[0.25, 0, 0]}>
            <torusGeometry args={[12.5, 0.08, 16, 84]} />
            <meshBasicMaterial
              color={isDivine ? '#D4AF37' : '#5CEEFF'}
              transparent
              opacity={0.48}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.8, -4]}>
            <ringGeometry args={[8.5, 13.5, 72]} />
            <meshBasicMaterial
              color={isDivine ? '#F6D365' : '#FF4D9A'}
              transparent
              opacity={0.22}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* Floating 3D Spatial Showcase Panel Directly in the Sky */}
          <Html position={[0, 0.2, 0.5]} center transform={false} style={{ pointerEvents: 'auto' }}>
            <div className="spatial-info-veil w-[94vw] max-w-[1140px] select-none space-y-5">
              {/* Header + Descend Back Button */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="borderless-eyebrow flex items-center gap-2">
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>RAYDER IMUT · 3D SKY WEB SHOWCASE</span>
                  </p>
                  <h2 className="borderless-heading text-2xl sm:text-3xl font-bold">
                    {lang === 'id'
                      ? 'Koleksi Website Karya Rayder Imut'
                      : "Rayder Imut's Live Web Collection"}
                  </h2>
                  <p className="borderless-body text-xs sm:text-sm max-w-2xl">
                    {lang === 'id'
                      ? 'Melayang di angkasa dunia 3D — pilih salah satu dari empat website di bawah ini untuk langsung mengunjungi situs live-nya.'
                      : 'Floating in the 3D sky realm — pick any of the four websites below to open its live experience directly.'}
                  </p>
                </div>

                <button
                  id="descend-rayder-showcase-btn"
                  type="button"
                  onClick={() => setPos07SkyView(null)}
                  className="editorial-cta text-xs"
                >
                  <ArrowDown className="h-4 w-4" />
                  <span>{lang === 'id' ? 'Turun ke Pos 07' : 'Descend to Pos 07'}</span>
                </button>
              </div>

              <div className="hairline-rule w-full" />

              {/* 4 Floating Website Cards with Looping Animated Previews */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {RAYDER_SKY_SITES.map((site) => (
                  <article
                    key={site.id}
                    className="group flex flex-col justify-between rounded-2xl p-3.5 transition-all duration-300 hover:-translate-y-1.5"
                    style={{
                      background: isDivine
                        ? 'linear-gradient(155deg, rgba(255, 252, 244, 0.88), rgba(226, 240, 252, 0.78))'
                        : 'linear-gradient(155deg, rgba(20, 30, 56, 0.88), rgba(12, 18, 36, 0.92))',
                      border: isDivine
                        ? '1px solid rgba(184, 131, 20, 0.28)'
                        : '1px solid rgba(92, 238, 255, 0.28)',
                      boxShadow: isDivine
                        ? '0 16px 34px -14px rgba(122, 82, 11, 0.22)'
                        : '0 18px 40px -14px rgba(0, 0, 0, 0.6)',
                    }}
                  >
                    <div className="space-y-3">
                      <AnimatedSiteCardPreview site={site} />

                      <div className="space-y-1">
                        <p className="borderless-eyebrow text-[9.5px]">{site.tag[lang]}</p>
                        <h3 className="borderless-heading text-base font-bold">{site.name}</h3>
                        <p className="borderless-body text-[11.5px] leading-relaxed">
                          {site.description[lang]}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 mt-3 border-t border-current/10">
                      <a
                        href={site.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="editorial-cta text-[11px] w-full justify-between"
                      >
                        <span>{lang === 'id' ? 'Kunjungi Website' : 'Visit Website'}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </Html>
        </group>
      )}
    </group>
  )
}
