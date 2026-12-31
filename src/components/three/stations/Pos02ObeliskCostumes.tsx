import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Compass, RefreshCw } from 'lucide-react'
import * as THREE from 'three'
import { useAppStore } from '../../../store/useAppStore'
import type { CostumePair, LoreMonolith, RealmMode } from '../../../types/data'
import { resolveTexture } from '../../../utils/AssetRegistry'
import { circularDist, StationFocusGroup } from './StationFocusGroup'

const CONCAVE_RADIUS = 10.8
const CAMERA_LOCAL_Z = 12.5

interface ConcaveCostumeNodeProps {
  pair: CostumePair
  angle: number
  activeRealm: RealmMode
  lang: 'en' | 'id'
  isFlipped: boolean
  onFlip: () => void
  onOpenLightbox: (realm: RealmMode) => void
}

function ConcaveCostumeNode({
  pair,
  angle,
  activeRealm,
  lang,
  isFlipped,
  onFlip,
  onOpenLightbox,
}: ConcaveCostumeNodeProps) {
  const [hovered, setHovered] = useState(false)
  const cardGroupRef = useRef<THREE.Group>(null)
  const flipRotRef = useRef(0)

  const displayRealm: RealmMode = isFlipped
    ? activeRealm === 'divine'
      ? 'twilight'
      : 'divine'
    : activeRealm
  const side = displayRealm === 'divine' ? pair.divine : pair.twilight
  const isDivineDisplay = displayRealm === 'divine'

  const texture = useMemo(
    () =>
      resolveTexture(
        side.path,
        displayRealm,
        'character',
        side.name.en,
        side.tag.en,
        pair.index * 7
      ),
    [side.path, displayRealm, side.name.en, side.tag.en, pair.index]
  )

  const x = Math.sin(angle) * CONCAVE_RADIUS
  const z = CAMERA_LOCAL_Z - Math.cos(angle) * CONCAVE_RADIUS

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const t = state.clock.getElapsedTime()
    if (!cardGroupRef.current) return

    const targetScale = hovered ? 1.09 : 1.0
    cardGroupRef.current.scale.setScalar(
      THREE.MathUtils.damp(cardGroupRef.current.scale.x, targetScale, 8, dt)
    )
    cardGroupRef.current.position.y =
      0.15 + Math.sin(t * 1.4 + pair.index) * 0.08 + (hovered ? 0.14 : 0)

    const targetFlip = isFlipped ? Math.PI : 0
    flipRotRef.current = THREE.MathUtils.damp(flipRotRef.current, targetFlip, 9, dt)
  })

  return (
    <group position={[x, 0, z]} rotation={[0, -angle, 0]}>
      {/* Glowing Concave Pedestal Disc under each Costume */}
      <mesh position={[0, -2.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.15, 1.42, 40]} />
        <meshBasicMaterial
          color={isDivineDisplay ? '#D4AF37' : '#5CEEFF'}
          transparent
          opacity={hovered ? 0.85 : 0.42}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 3D Transparent Costume Plane arranged along the Concave Arc */}
      <group
        ref={cardGroupRef}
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
          onOpenLightbox(displayRealm)
        }}
      >
        {/* Subtle vertical arch halo behind costume */}
        <mesh position={[0, 0.1, -0.15]}>
          <ringGeometry args={[1.45, 1.52, 48]} />
          <meshBasicMaterial
            color={isDivineDisplay ? '#F0C45A' : '#FF4D9A'}
            transparent
            opacity={hovered ? 0.65 : 0.28}
            side={THREE.DoubleSide}
          />
        </mesh>

        <mesh>
          <planeGeometry args={[2.75, 4.15]} />
          <meshBasicMaterial
            map={texture}
            transparent
            alphaTest={0.02}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Floating 3D World-Space Caption & Quick-Peek Flip right beneath Costume */}
      <Html
        transform
        distanceFactor={4.2}
        position={[0, -2.85, 0.15]}
        style={{ pointerEvents: 'none' }}
      >
        <div className="spatial-info-veil-compact w-[240px] text-center select-none space-y-1">
          <p className="borderless-eyebrow text-[9px]">{side.tag[lang]}</p>
          <p className="borderless-heading text-xs font-bold">{side.name[lang]}</p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onFlip()
            }}
            style={{ pointerEvents: 'auto' }}
            className="mt-1 inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.18em] uppercase opacity-85 hover:opacity-100 transition-opacity"
          >
            <RefreshCw className="h-3 w-3" style={{ color: 'var(--realm-accent)' }} />
            <span style={{ color: 'var(--realm-accent)' }}>
              {lang === 'id' ? 'Intip Sisi Lawan' : 'Quick-Peek Flip'}
            </span>
          </button>
        </div>
      </Html>
    </group>
  )
}

interface WingMonolithProps {
  monolith: LoreMonolith
  angle: number
  isDivine: boolean
  isSelected: boolean
  lang: 'en' | 'id'
  onSelect: () => void
}

function ConcaveLoreMonolith({
  monolith,
  angle,
  isDivine,
  isSelected,
  lang,
  onSelect,
}: WingMonolithProps) {
  const r = CONCAVE_RADIUS + 0.8
  const x = Math.sin(angle) * r
  const z = CAMERA_LOCAL_Z - Math.cos(angle) * r

  return (
    <group position={[x, 0.2, z]} rotation={[0, -angle, 0]}>
      <mesh
        position={[0, 0, -0.4]}
        onClick={(e) => {
          e.stopPropagation()
          onSelect()
        }}
      >
        <boxGeometry args={[2.2, 4.6, 0.35]} />
        <meshStandardMaterial
          color={isDivine ? '#F7EAD2' : '#1E2438'}
          emissive={isSelected ? (isDivine ? '#F0C45A' : '#5CEEFF') : isDivine ? '#C89B3C' : '#4A5D8A'}
          emissiveIntensity={isSelected ? 0.65 : 0.22}
          metalness={0.72}
          roughness={0.28}
        />
      </mesh>

      <Html
        transform
        distanceFactor={4.2}
        position={[0, 0.1, 0.05]}
        style={{ pointerEvents: 'auto' }}
      >
        <div
          onClick={onSelect}
          className="spatial-info-veil-compact w-[250px] cursor-pointer select-none space-y-2 text-left"
        >
          <p className="borderless-eyebrow text-[10px]">
            MONOLIT {monolith.numeral} · {monolith.tag[lang]}
          </p>
          <h3 className="borderless-heading text-sm font-bold">{monolith.title[lang]}</h3>
          <div className="hairline-rule w-24" />
          <p className="borderless-body text-[11.5px] leading-relaxed">{monolith.body[lang]}</p>
        </div>
      </Html>
    </group>
  )
}

/**
 * POS 02 — Lore & Concave Hall of Costumes (`Melengkung Cekung` + ±90° Head-Turn)
 * - 5 Costumes arranged in a wide 3D concave semicircle arc around the visitor (-56° .. +56°).
 * - Flanking 3D Lore Monoliths along the outer concave wings (-82° left, +82° right) & center arch,
 *   discoverable by turning your head ±90° left and right!
 */
export function Pos02ObeliskCostumes() {
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const currentPos = useAppStore((s) => s.currentPos)
  const scrollProgress = useAppStore((s) => s.scrollProgress)
  const lore = useAppStore((s) => s.data.lore)
  const selectedLoreId = useAppStore((s) => s.selectedLoreId)
  const setSelectedLoreId = useAppStore((s) => s.setSelectedLoreId)
  const flippedCostumes = useAppStore((s) => s.flippedCostumes)
  const toggleCostumeFlip = useAppStore((s) => s.toggleCostumeFlip)
  const setLightboxItem = useAppStore((s) => s.setLightboxItem)

  const obeliskRef = useRef<THREE.Group>(null)
  const isDivine = activeRealm === 'divine'
  const isFocused = currentPos === 2 && circularDist(scrollProgress, 2 / 9) < 0.045

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    if (obeliskRef.current) {
      obeliskRef.current.rotation.y = Math.sin(t * 0.35) * 0.18
      obeliskRef.current.position.y = 2.2 + Math.sin(t * 0.9) * 0.2
    }
  })

  const monoliths = lore?.monoliths ?? []
  const costumes = lore?.costumes ?? []
  const activeMonolith = monoliths.find((m) => m.id === selectedLoreId) ?? monoliths[0]

  // 5 Costumes evenly spaced along a wide concave arc (-56° to +56°)
  const costumeAngles = [-0.98, -0.49, 0, 0.49, 0.98]
  // Flanking 90° Wing Lore Monoliths (-82° Left, +82° Right)
  const wingAngles = [-1.42, 1.42]

  return (
    <StationFocusGroup index={2}>
      {/* Concave Curved Architectural Stage Track beneath the 5 Costumes */}
      <mesh
        position={[0, -2.4, CAMERA_LOCAL_Z]}
        rotation={[-Math.PI / 2, 0, Math.PI * 0.1]}
      >
        <ringGeometry args={[CONCAVE_RADIUS - 1.4, CONCAVE_RADIUS + 1.4, 72, 1, 0, Math.PI * 1.15]} />
        <meshBasicMaterial
          color={isDivine ? '#D4AF37' : '#5CEEFF'}
          transparent
          opacity={0.18}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, -2.38, CAMERA_LOCAL_Z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[CONCAVE_RADIUS - 1.45, CONCAVE_RADIUS - 1.38, 96]} />
        <meshBasicMaterial
          color={isDivine ? '#B88314' : '#5CEEFF'}
          transparent
          opacity={0.45}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Towering Central Solar / Corrupted Obelisk Behind the Concave Amphitheater */}
      <group ref={obeliskRef} position={[0, 2.2, -4.5]}>
        {isDivine ? (
          <>
            <mesh>
              <cylinderGeometry args={[0.62, 1.15, 11.5, 4]} />
              <meshStandardMaterial color="#F0C45A" metalness={0.75} roughness={0.26} />
            </mesh>
            <mesh position={[0, 6.7, 0]}>
              <coneGeometry args={[0.63, 1.9, 4]} />
              <meshStandardMaterial
                color="#FFF5D6"
                emissive="#F0C45A"
                emissiveIntensity={0.65}
                metalness={0.85}
                roughness={0.16}
              />
            </mesh>
          </>
        ) : (
          <>
            <mesh position={[-0.35, -2.5, 0]} rotation={[0, 0, 0.08]}>
              <cylinderGeometry args={[0.78, 1.15, 5.4, 4]} />
              <meshStandardMaterial color="#232A40" metalness={0.78} roughness={0.26} />
            </mesh>
            <mesh position={[0.45, 3.2, 0.2]} rotation={[0.06, 0.25, -0.11]}>
              <cylinderGeometry args={[0.55, 0.82, 5.0, 4]} />
              <meshStandardMaterial
                color="#1C2236"
                emissive="#5CEEFF"
                emissiveIntensity={0.38}
                metalness={0.82}
                roughness={0.22}
              />
            </mesh>
            <mesh position={[0, 0.4, 0]} rotation={[Math.PI / 2.2, 0.2, 0]}>
              <torusGeometry args={[2.5, 0.045, 14, 64]} />
              <meshBasicMaterial color="#5CEEFF" />
            </mesh>
          </>
        )}
      </group>

      {/* 5 Costumes Lined Up Along the Concave 3D Curve */}
      {isFocused &&
        costumes.map((pair, idx) => {
          const angle = costumeAngles[idx] ?? 0
          const isFlipped = Boolean(flippedCostumes[pair.id])
          return (
            <ConcaveCostumeNode
              key={pair.id}
              pair={pair}
              angle={angle}
              activeRealm={activeRealm}
              lang={lang}
              isFlipped={isFlipped}
              onFlip={() => toggleCostumeFlip(pair.id)}
              onOpenLightbox={(displayRealm) => {
                const side = displayRealm === 'divine' ? pair.divine : pair.twilight
                setLightboxItem({
                  title: side.name[lang],
                  subtitle: side.tag[lang],
                  caption: side.description[lang],
                  assetPath: side.path,
                  realm: displayRealm,
                  variant: 'character',
                  slotIndex: pair.index,
                })
              }}
            />
          )
        })}

      {/* Flanking ±82° Concave Wing Lore Monoliths (Visible when turning ±90° Left/Right) */}
      {isFocused &&
        [monoliths[0], monoliths[2]].map((m, idx) => {
          if (!m) return null
          return (
            <ConcaveLoreMonolith
              key={m.id}
              monolith={m}
              angle={wingAngles[idx]}
              isDivine={isDivine}
              isSelected={m.id === activeMonolith?.id}
              lang={lang}
              onSelect={() => setSelectedLoreId(m.id)}
            />
          )
        })}

      {/* Upper Floating Concave Header & Lore Selector */}
      {isFocused && (
        <Html
          transform
          distanceFactor={4.2}
          position={[0, 3.35, 1.8]}
          style={{ pointerEvents: 'auto' }}
        >
          <div className="spatial-info-veil-compact w-[680px] text-center select-none space-y-2">
            <p className="borderless-eyebrow text-[10px]">
              POS 02 · {isDivine ? 'SOLAR OBELISK & CONCAVE HALL OF COSTUMES' : 'MOONLIT OBELISK & CONCAVE HALL OF COSTUMES'}
            </p>
            <div className="flex items-center justify-center gap-6">
              {monoliths.map((m) => {
                const active = m.id === activeMonolith?.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedLoreId(m.id)}
                    className={`transition-opacity ${active ? 'opacity-100 font-bold' : 'opacity-60 hover:opacity-95'}`}
                  >
                    <span className="borderless-eyebrow text-[10px]">
                      {m.numeral}. {m.tag[lang]}
                    </span>
                  </button>
                )
              })}
            </div>
            {activeMonolith && (
              <p className="borderless-body text-xs max-w-xl mx-auto">
                <strong className="font-display tracking-wider uppercase mr-2">
                  {activeMonolith.title[lang]}:
                </strong>
                {activeMonolith.body[lang]}
              </p>
            )}
            <p className="inline-flex items-center gap-1.5 borderless-muted text-[10px] tracking-[0.18em] uppercase">
              <Compass className="h-3 w-3" style={{ color: 'var(--realm-accent)' }} />
              <span>
                {lang === 'id'
                  ? 'Gerakkan kursor ke kiri / kanan (±90°) untuk menelusuri lengkungan kostum & monolit lore'
                  : 'Move cursor left / right (±90°) to explore the concave costume arc & lore monoliths'}
              </span>
            </p>
          </div>
        </Html>
      )}
    </StationFocusGroup>
  )
}
