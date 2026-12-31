import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import {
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

const DANGER_PHOTOS_DIVINE: DangerPhotoSpec[] = [
  {
    id: 'danger-divine-01',
    path: '/assets/divine/danger_zone/danger_01.webp',
    slotIndex: 901,
    title: { en: 'FORBIDDEN SOLAR ARCHIVE', id: 'ARSIP SURYA TERLARANG' },
    subtitle: { en: 'DIVINE MEMORY · 01', id: 'MEMORI DIVINE · 01' },
    caption: {
      en: 'A radiant silhouette captured beyond the outer boundary of Nephthya Anya’s Divine realm.',
      id: 'Siluet bercahaya yang tertangkap di luar batas terjauh dunia Divine Nephthya Anya.',
    },
  },
  {
    id: 'danger-divine-02',
    path: '/assets/divine/danger_zone/danger_02.webp',
    slotIndex: 902,
    title: { en: "THE UNSEALED PHARAOH'S GAZE", id: 'TATAPAN FIRAUN YANG TERBUKA' },
    subtitle: { en: 'DIVINE MEMORY · 02', id: 'MEMORI DIVINE · 02' },
    caption: {
      en: 'Ancient solar eyes awakened high in the open sky — gazing straight through the observer.',
      id: 'Mata surya kuno yang terbangun tinggi di angkasa terbuka — menatap langsung menembus pengunjung.',
    },
  },
  {
    id: 'danger-divine-03',
    path: '/assets/divine/danger_zone/danger_03.webp',
    slotIndex: 903,
    title: { en: 'GOLDEN ZENITH RESONANCE', id: 'RESONANSI PUNCAK EMAS' },
    subtitle: { en: 'DIVINE MEMORY · 03', id: 'MEMORI DIVINE · 03' },
    caption: {
      en: 'Pure sunlit radiance suspended high above the Offering Altar.',
      id: 'Cahaya surya murni yang melayang tinggi di atas Altar Persembahan.',
    },
  },
  {
    id: 'danger-divine-04',
    path: '/assets/divine/danger_zone/danger_04.webp',
    slotIndex: 904,
    title: { en: 'CROWN OF NEPHTHYS', id: 'MAHKOTA SANG NEPHTHYS' },
    subtitle: { en: 'DIVINE MEMORY · 04', id: 'MEMORI DIVINE · 04' },
    caption: {
      en: 'Fragments of an ancient golden diadem suspended freely in open air.',
      id: 'Pecahan mahkota emas kuno yang melayang bebas di udara terbuka.',
    },
  },
  {
    id: 'danger-divine-05',
    path: '/assets/divine/danger_zone/danger_05_clean.webp',
    slotIndex: 905,
    title: { en: 'BEYOND THE VEIL OF ETERNITY', id: 'DI BALIK TIRAI KEABADIAN' },
    subtitle: { en: 'DIVINE MEMORY · 05', id: 'MEMORI DIVINE · 05' },
    caption: {
      en: 'The deepest secret of UVER ID’s Egyptian Goddess — reserved only for those who ascend.',
      id: 'Rahasia terdalam sang Dewi Mesir UVER ID — khusus bagi mereka yang melesat ke puncak.',
    },
  },
  {
    id: 'danger-divine-06',
    path: '/assets/divine/danger_zone/danger_06.webp',
    slotIndex: 906,
    title: { en: 'CELESTIAL OASIS MIRAGE', id: 'FATAMORGANA OASIS SURGAWI' },
    subtitle: { en: 'DIVINE MEMORY · 06', id: 'MEMORI DIVINE · 06' },
    caption: {
      en: 'A sixth golden relic floating effortlessly across the sunlit horizon.',
      id: 'Relik emas keenam yang melayang bebas di cakrawala bermandikan cahaya surya.',
    },
  },
]

const DANGER_PHOTOS_TWILIGHT: DangerPhotoSpec[] = [
  {
    id: 'danger-twilight-01',
    path: '/assets/twilight/danger_zone/danger_01.webp',
    slotIndex: 911,
    title: { en: 'FORBIDDEN ECLIPSE ARCHIVE', id: 'ARSIP GERHANA TERLARANG' },
    subtitle: { en: 'TWILIGHT MEMORY · 01', id: 'MEMORI TWILIGHT · 01' },
    caption: {
      en: 'A shadowed silhouette drifting freely under the moonlit obsidian sky.',
      id: 'Siluet bayangan yang melayang bebas di bawah langit obsidian bermandikan cahaya bulan.',
    },
  },
  {
    id: 'danger-twilight-02',
    path: '/assets/twilight/danger_zone/danger_02.webp',
    slotIndex: 912,
    title: { en: 'NEON CORRUPTION: ZERO HOUR', id: 'KORUPSI NEON: DETIK NOL' },
    subtitle: { en: 'TWILIGHT MEMORY · 02', id: 'MEMORI TWILIGHT · 02' },
    caption: {
      en: 'The exact instant Twilight obsidian lightning reached peak resonance.',
      id: 'Momen tepat ketika petir obsidian Twilight mencapai resonansi puncak.',
    },
  },
  {
    id: 'danger-twilight-03',
    path: '/assets/twilight/danger_zone/danger_03.webp',
    slotIndex: 913,
    title: { en: 'MIDNIGHT SUCCUBUS GAZE', id: 'TATAPAN SUCCUBUS TENGAH MALAM' },
    subtitle: { en: 'TWILIGHT MEMORY · 03', id: 'MEMORI TWILIGHT · 03' },
    caption: {
      en: 'A hypnotic midnight apparition suspended high above the Twilight Altar.',
      id: 'Penampakan tengah malam yang memikat melayang tinggi di atas Altar Twilight.',
    },
  },
  {
    id: 'danger-twilight-04',
    path: '/assets/twilight/danger_zone/danger_04.webp',
    slotIndex: 914,
    title: { en: 'SHATTERED ECLIPSE CROWN', id: 'MAHKOTA GERHANA YANG PECAH' },
    subtitle: { en: 'TWILIGHT MEMORY · 04', id: 'MEMORI TWILIGHT · 04' },
    caption: {
      en: 'Final sealed relic floating in the open moonlit abyss.',
      id: 'Relik tersegel terakhir yang melayang bebas di angkasa malam terbuka.',
    },
  },
]

/**
 * Ultra-lightweight InstancedMesh rocket speed-streaks (1 GPU draw call)
 * rushing downward during ascent/descent between Pos 07 and y = +68.
 */
function RocketAscentStreaks({ active, isDivine }: { active: boolean; isDivine: boolean }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const streaks = useMemo(
    () =>
      Array.from({ length: 32 }, (_, i) => {
        const angle = (i / 32) * Math.PI * 2
        const r = 6.5 + (i % 6) * 2.4
        return {
          x: Math.cos(angle) * r,
          y: 6 + ((i * 5.7) % 58),
          z: Math.sin(angle) * r - 4,
          len: 3.2 + (i % 4) * 1.4,
          speed: 26 + (i % 5) * 6,
        }
      }),
    []
  )

  useFrame((_, rawDelta) => {
    if (!active || !meshRef.current) return
    const dt = Math.min(rawDelta, 0.05)
    for (let i = 0; i < streaks.length; i++) {
      const s = streaks[i]
      s.y -= s.speed * dt
      if (s.y < 2) s.y = 66
      dummy.position.set(s.x, s.y, s.z)
      dummy.scale.set(1, s.len, 1)
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)
    }
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, streaks.length]}
      visible={active}
      frustumCulled={false}
    >
      <cylinderGeometry args={[0.022, 0.022, 1, 5]} />
      <meshBasicMaterial
        color={isDivine ? '#F6D365' : '#7CEEFF'}
        transparent
        opacity={0.62}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </instancedMesh>
  )
}

/**
 * Animated Looping Chess Match Preview for the WebChess Card inside the Floating 3D Showcase.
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

/**
 * Silky 60 FPS GPU-composited scrolling website preview for GymCalc (zero iframe/WebGL flicker).
 */
function GymCalcScrollPreview() {
  return (
    <div className="pointer-events-none relative h-full w-full overflow-hidden bg-[#091C19]">
      <div className="anim-site-scroll-loop space-y-2.5 p-3 text-left text-white">
        {/* Hero Header */}
        <div className="rounded-lg bg-gradient-to-r from-[#134E4A] to-[#0F766E] p-2.5 border border-[#34D399]/35">
          <p className="text-[7px] font-bold tracking-[0.22em] uppercase text-[#6EE7B7]">
            FITNESS & HEALTH SUITE
          </p>
          <p className="text-[11px] font-extrabold tracking-wide text-white mt-0.5">
            GymCalc Smart Tracker
          </p>
          <div className="mt-2 flex gap-1.5">
            <span className="rounded bg-[#34D399] px-1.5 py-0.5 text-[6.5px] font-bold text-[#052E2B]">
              BMI 21.4
            </span>
            <span className="rounded bg-white/15 px-1.5 py-0.5 text-[6.5px] text-white/90">
              2,150 kcal
            </span>
          </div>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { label: 'BMR', val: '1,680' },
            { label: 'PROTEIN', val: '142g' },
            { label: 'WATER', val: '2.8L' },
          ].map((m) => (
            <div key={m.label} className="rounded-md bg-white/8 p-1.5 border border-white/10">
              <p className="text-[6px] tracking-[0.16em] text-[#6EE7B7]">{m.label}</p>
              <p className="text-[9.5px] font-bold text-white mt-0.5">{m.val}</p>
            </div>
          ))}
        </div>

        {/* Macro Progress Bars */}
        <div className="rounded-lg bg-white/6 p-2 space-y-1.5 border border-white/10">
          <p className="text-[6.5px] font-semibold tracking-[0.18em] uppercase text-[#A7F3D0]">
            DAILY WORKOUT & MACROS
          </p>
          {[
            { label: 'Protein', w: '82%', col: '#34D399' },
            { label: 'Carbs', w: '68%', col: '#38BDF8' },
            { label: 'Healthy Fats', w: '54%', col: '#FBBF24' },
          ].map((bar) => (
            <div key={bar.label} className="space-y-0.5">
              <div className="flex justify-between text-[6.5px] text-white/80">
                <span>{bar.label}</span>
                <span>{bar.w}</span>
              </div>
              <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
                <div className="h-full rounded-full" style={{ width: bar.w, background: bar.col }} />
              </div>
            </div>
          ))}
        </div>

        {/* Workout Plan Cards */}
        <div className="grid grid-cols-2 gap-1.5">
          <div className="rounded-md bg-[#113630] p-2 border border-[#34D399]/25">
            <p className="text-[7px] font-bold text-[#6EE7B7]">UPPER BODY</p>
            <p className="text-[6.5px] text-white/75 mt-0.5">45 min · 320 kcal</p>
          </div>
          <div className="rounded-md bg-[#113630] p-2 border border-[#34D399]/25">
            <p className="text-[7px] font-bold text-[#6EE7B7]">CORE & CARDIO</p>
            <p className="text-[6.5px] text-white/75 mt-0.5">30 min · 260 kcal</p>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Silky 60 FPS GPU-composited scrolling website preview for Nephthya Anya First (zero iframe/WebGL flicker).
 */
function NephthyaFirstScrollPreview() {
  return (
    <div className="pointer-events-none relative h-full w-full overflow-hidden bg-[#1D140B]">
      <div className="anim-site-scroll-loop space-y-2.5 p-3 text-left text-white">
        {/* Golden Hero Banner */}
        <div className="rounded-lg bg-gradient-to-br from-[#5C3A12] via-[#8F6018] to-[#D4AF37] p-2.5 border border-[#F6D365]/45">
          <p className="text-[6.5px] font-bold tracking-[0.22em] uppercase text-[#FEF3C7]">
            UVER ID · 3RD GENERATION · ☀️☥
          </p>
          <p className="font-display text-[11px] font-extrabold tracking-wider text-white mt-0.5">
            NEPHTHYA ANYA
          </p>
          <p className="text-[6.5px] text-[#FEF9C3]/90 mt-0.5">
            Twilight&apos;s Shroud of The Endless Sky
          </p>
        </div>

        {/* Profile & Stats */}
        <div className="grid grid-cols-2 gap-1.5">
          <div className="rounded-md bg-white/8 p-2 border border-[#F6D365]/25">
            <p className="text-[6px] tracking-[0.16em] text-[#F6D365]">DEBUT DATE</p>
            <p className="text-[8.5px] font-bold text-white mt-0.5">11 Mar 2022</p>
          </div>
          <div className="rounded-md bg-white/8 p-2 border border-[#F6D365]/25">
            <p className="text-[6px] tracking-[0.16em] text-[#F6D365]">COMMUNITY</p>
            <p className="text-[8.5px] font-bold text-white mt-0.5">4.3K+ Mummy</p>
          </div>
        </div>

        {/* Lore & Costumes Section */}
        <div className="rounded-lg bg-white/6 p-2 border border-[#F6D365]/20 space-y-1">
          <p className="text-[6.5px] font-bold tracking-[0.18em] uppercase text-[#F6D365]">
            EGYPTIAN GODDESS LORE & ARCHIVE
          </p>
          <div className="h-1.5 w-full rounded bg-white/15" />
          <div className="h-1.5 w-4/5 rounded bg-white/10" />
          <div className="h-1.5 w-3/5 rounded bg-white/10" />
        </div>

        {/* Schedule & Media Footer */}
        <div className="grid grid-cols-3 gap-1.5">
          {['LIVE', 'COVER', 'JADWAL'].map((tag) => (
            <div
              key={tag}
              className="rounded bg-[#3B260F] py-1.5 text-center text-[6.5px] font-bold tracking-[0.16em] text-[#F6D365] border border-[#F6D365]/30"
            >
              {tag}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function AnimatedSiteCardPreview({ site }: { site: RayderSiteSpec }) {
  return (
    <div
      className="relative aspect-[16/10] w-full overflow-hidden rounded-xl"
      style={{ background: site.gradient, transform: 'translateZ(0)', backfaceVisibility: 'hidden' }}
    >
      <div className="relative z-20 flex items-center justify-between px-3 py-1 bg-black/45">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-white/70" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/45" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
        </div>
        <span className="text-[8.5px] font-semibold tracking-[0.2em] uppercase text-white/90">
          {site.name}
        </span>
      </div>

      <div className="relative h-[calc(100%-22px)] w-full overflow-hidden">
        {site.id === 'gymcalc' && <GymCalcScrollPreview />}
        {site.id === 'nephthya-first' && <NephthyaFirstScrollPreview />}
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

function computeBillboardSize(aspect: number): { width: number; height: number } {
  if (!Number.isFinite(aspect) || aspect <= 0.1) {
    return { width: 8.6, height: 14.2 }
  }
  if (aspect > 1.25) {
    // 16:9 landscape & widescreen floating photos
    const width = 15.2
    const height = Math.max(6.8, Math.min(10.8, width / aspect))
    return { width, height }
  }
  if (aspect < 0.85) {
    // 9:16 portrait & tall vertical floating photos
    const height = 14.8
    const width = Math.max(7.2, Math.min(10.4, height * aspect))
    return { width, height }
  }
  // Square / near-square floating photos
  const height = 11.8
  return { width: height * aspect, height }
}

/**
 * Frameless Monumental Floating Photo for Danger Zone (billboard scale concept, floating freely in open sky).
 * Equidistant along a camera-centered concave arc so every photo is 100% visible and properly proportioned.
 * Automatically adapts to 9:16 portrait, 16:9 landscape, or any natural image aspect ratio.
 */
function DangerZoneBillboard3D({
  item,
  index,
  angle,
  arcRadius,
  isVisible,
  onDimensionsChange,
}: {
  item: DangerPhotoSpec
  index: number
  angle: number
  arcRadius: number
  isVisible: boolean
  onDimensionsChange: (id: string, width: number) => void
}) {
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const setLightboxItem = useAppStore((s) => s.setLightboxItem)
  const [hovered, setHovered] = useState(false)
  const [dims, setDims] = useState<{ width: number; height: number }>({
    width: 8.6,
    height: 14.2,
  })
  const measuredAspectRef = useRef<number>(0)
  const groupRef = useRef<THREE.Group>(null)

  const texture = useMemo(
    () =>
      resolveTexture(
        item.path,
        activeRealm,
        'card',
        item.title.en,
        item.subtitle.en,
        item.slotIndex
      ),
    [item, activeRealm]
  )

  // Center the concave arc directly around the viewer's sky camera (local z = +15.0)
  const x = Math.sin(angle) * arcRadius
  const z = 15.0 - Math.cos(angle) * arcRadius

  useFrame((state, rawDelta) => {
    // Detect natural image dimensions once texture finishes loading (supports 9:16, 16:9, etc.)
    const img = texture.image as
      | { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number }
      | undefined
    const imgW = img?.naturalWidth || img?.width || 0
    const imgH = img?.naturalHeight || img?.height || 0
    if (imgW > 0 && imgH > 0) {
      const aspect = imgW / imgH
      if (Math.abs(aspect - measuredAspectRef.current) > 0.02) {
        measuredAspectRef.current = aspect
        const next = computeBillboardSize(aspect)
        setDims(next)
        onDimensionsChange(item.id, next.width)
      }
    }

    if (!isVisible || !groupRef.current) return
    const dt = Math.min(rawDelta, 0.05)
    const targetScale = hovered ? 1.05 : 1.0
    const s = THREE.MathUtils.damp(groupRef.current.scale.x, targetScale, 7.5, dt)
    groupRef.current.scale.setScalar(s)
    // Gentle weightless open-air floating bob
    groupRef.current.position.y = Math.sin(state.clock.getElapsedTime() * 0.85 + index * 1.15) * 0.24
  })

  return (
    <group ref={groupRef} position={[x, 0, z]} rotation={[0, -angle, 0]}>
      {/* Pure Frameless Floating Photo Surface (Zero Rigid Backing Board, Zero Text) */}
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
            realm: activeRealm,
            variant: 'card',
            slotIndex: item.slotIndex,
          })
        }}
      >
        <planeGeometry args={[dims.width, dims.height]} />
        <meshBasicMaterial
          map={texture}
          transparent
          alphaTest={0.08}
          side={THREE.DoubleSide}
          toneMapped={false}
          fog={false}
        />
      </mesh>
    </group>
  )
}

/**
 * High-Altitude 3D Sky Realms mounted at y = +68 directly above Pos 07:
 * - Zero-lag 60 FPS rocket launch: Danger Zone floats monumental frameless photos
 *   (6 in Divine, 4 in Twilight) along a concave camera-centered arc; Rayder Imut Showcase floats 4 animated site cards.
 */
export function Pos07SkyRealms() {
  const pos07SkyView = useAppStore((s) => s.pos07SkyView)
  const setPos07SkyView = useAppStore((s) => s.setPos07SkyView)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)

  const [skyReady, setSkyReady] = useState(false)
  const [billboardWidths, setBillboardWidths] = useState<Record<string, number>>({})
  const haloRingRef = useRef<THREE.Mesh>(null)
  const isDivine = activeRealm === 'divine'

  const dangerPhotos = isDivine ? DANGER_PHOTOS_DIVINE : DANGER_PHOTOS_TWILIGHT

  const handleBillboardDimensionsChange = useMemo(
    () => (id: string, width: number) => {
      setBillboardWidths((prev) => {
        if (prev[id] !== undefined && Math.abs(prev[id] - width) < 0.05) return prev
        return { ...prev, [id]: width }
      })
    },
    []
  )

  const dangerArcRadius = isDivine ? 36.0 : 24.5
  const dangerAngles = useMemo(() => {
    // Mode Twilight: wide-spaced sweeping concave semi-circle (-65°..+65°) facing directly inward toward viewer
    if (!isDivine) {
      const n = dangerPhotos.length
      if (n <= 1) return [0]
      const halfSpan = Math.PI * 0.36 // ±65° (130° grand concave semi-circle)
      return dangerPhotos.map((_, i) => -halfSpan + (i / (n - 1)) * (halfSpan * 2))
    }

    const gap = 1.6
    const widths = dangerPhotos.map((p) => billboardWidths[p.id] ?? 8.6)
    const centers: number[] = []
    let cursor = 0
    for (let i = 0; i < widths.length; i++) {
      if (i === 0) {
        centers.push(0)
        cursor = widths[0] / 2
      } else {
        const nextCenter = cursor + gap + widths[i] / 2
        centers.push(nextCenter)
        cursor = nextCenter + widths[i] / 2
      }
    }
    const mid = (centers[0] + centers[centers.length - 1]) / 2
    return centers.map((c) => (c - mid) / dangerArcRadius)
  }, [billboardWidths, dangerPhotos, dangerArcRadius, isDivine])

  // Mount floating Showcase HTML strictly AFTER the 950ms rocket flight completes for 60 FPS launch
  useEffect(() => {
    if (!pos07SkyView) {
      setSkyReady(false)
      return
    }
    const uiTimer = window.setTimeout(() => setSkyReady(true), 1020)
    return () => {
      window.clearTimeout(uiTimer)
    }
  }, [pos07SkyView])

  useEffect(() => {
    if (!pos07SkyView) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPos07SkyView(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pos07SkyView, setPos07SkyView])

  useFrame((state) => {
    if (pos07SkyView === 'rayder_showcase' && haloRingRef.current) {
      haloRingRef.current.rotation.y = state.clock.getElapsedTime() * 0.14
    }
  })

  const cardSurfaceStyle = {
    background: isDivine
      ? 'linear-gradient(155deg, rgba(255, 252, 244, 0.88), rgba(226, 240, 252, 0.78))'
      : 'linear-gradient(155deg, rgba(20, 30, 56, 0.88), rgba(12, 18, 36, 0.92))',
    border: isDivine
      ? '1px solid rgba(184, 131, 20, 0.28)'
      : '1px solid rgba(92, 238, 255, 0.28)',
    boxShadow: isDivine
      ? '0 16px 34px -14px rgba(122, 82, 11, 0.22)'
      : '0 18px 40px -14px rgba(0, 0, 0, 0.6)',
  }

  const isDangerActive = pos07SkyView === 'danger_zone'

  return (
    <group>
      {/* Ultra-lightweight Instanced Rocket Launch Speed-Streaks (1 GPU draw call) */}
      <RocketAscentStreaks active={pos07SkyView !== null} isDivine={isDivine} />

      {/* =====================================================================
          SKY REALM A: DANGER ZONE — MONUMENTAL FRAMELESS FLOATING PHOTOS
          Concave arc centered on viewer, pure floating photos (6 Divine / 4 Twilight),
          dynamically adapting to 9:16 portrait and 16:9 landscape aspect ratios.
         ===================================================================== */}
      <group position={[0, POS07_SKY_ALTITUDE, 0]} visible={isDangerActive}>
        {dangerPhotos.map((item, idx) => (
          <DangerZoneBillboard3D
            key={item.id}
            item={item}
            index={idx}
            angle={dangerAngles[idx] ?? 0}
            arcRadius={dangerArcRadius}
            isVisible={isDangerActive}
            onDimensionsChange={handleBillboardDimensionsChange}
          />
        ))}
      </group>

      {/* Shared High-Altitude Open-Sky Framing Ring for Rayder Showcase */}
      <group position={[0, POS07_SKY_ALTITUDE, 0]} visible={pos07SkyView === 'rayder_showcase'}>
        <mesh ref={haloRingRef} position={[0, 0.5, -9]} rotation={[0.25, 0, 0]}>
          <torusGeometry args={[12.5, 0.07, 14, 72]} />
          <meshBasicMaterial
            color={isDivine ? '#D4AF37' : '#5CEEFF'}
            transparent
            opacity={0.42}
          />
        </mesh>

        {/* =====================================================================
            SKY REALM B: RAYDER IMUT FLOATING 3D DEVELOPER SHOWCASE WORLD
           ===================================================================== */}
        {pos07SkyView === 'rayder_showcase' && skyReady && (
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
                    style={cardSurfaceStyle}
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
        )}
      </group>
    </group>
  )
}
