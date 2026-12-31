import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { ArrowDown, DoorOpen } from 'lucide-react'
import * as THREE from 'three'
import { createEdgeFadeConveyorMaterial } from '../../../shaders/EdgeFadeConveyorShader'
import { createWaterRippleMaterial } from '../../../shaders/WaterRippleShader'
import { useAppStore } from '../../../store/useAppStore'
import type { Pos04SlotItem, RealmMode } from '../../../types/data'
import { getFallbackTexture } from '../../../utils/FallbackTexture'
import { Pos04TexturePool } from '../../../utils/Pos04TexturePool'
import { StationFocusGroup } from './StationFocusGroup'

/**
 * Concave 180° Panoramic Geometry Constants:
 * - Strictly concave (-90° Left to +90° Right, NEVER wrapping 360° behind the visitor).
 * - Positioned spaciously forward ("agak ke depan"):
 *   Inside chamber, camera is at local z = 0; ARC_CENTER_Z = -4.5 and WALL_RADIUS = 21.5
 *   places the center front of the concave wall at z = -26.0 and the ±90° flanks at (±21.5, y, -4.5).
 * - Zero pillars ("batang-batang pilar dihilangkan").
 */
const WALL_RADIUS = 21.5
const ARC_CENTER_Z = -4.5
const ROW_COUNT = 6
const OVERHEAD_Y = 9.8
const FLOOR_Y = -6.8
const CONVEYOR_SPAN = 36
const LOTUS_COUNT = 28

interface CurvedRowProps {
  rowIndex: number
  items: Pos04SlotItem[]
  realm: RealmMode
  poolVersion: number
  onSelect: (item: Pos04SlotItem) => void
}

function PanoramicConcaveRow({ rowIndex, items, realm, poolVersion, onSelect }: CurvedRowProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [rowHovered, setRowHovered] = useState(false)
  const cardRefs = useRef<Array<THREE.Group | null>>([])
  const matRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([])
  const phaseRef = useRef(0)

  // Row 0 is top or bottom: arrange 6 rows cleanly from top to bottom
  // Rows 1, 3, 5 (rowIndex 0, 2, 4) flow Right -> Left (-1)
  // Rows 2, 4, 6 (rowIndex 1, 3, 5) flow Left -> Right (+1)
  const direction = rowIndex % 2 === 0 ? -1 : 1
  const rowY = 6.4 - rowIndex * 2.42
  const count = Math.max(items.length, 1)

  const placeholderTex = useMemo(
    () =>
      getFallbackTexture({
        key: `pos04_loading:${realm}`,
        realm,
        variant: 'pos04',
        title: realm === 'divine' ? 'Lotus Concave Archive' : 'Obsidian Concave Archive',
        subtitle: 'POS 04 · 180° CONCAVE',
        assetPath: `/public/assets/${realm}/pos04_gallery/`,
        width: 384,
        height: 216,
        seed: rowIndex + 1,
      }),
    [realm, rowIndex]
  )

  // Slightly curved concave card segment facing +Z in local card space (inward toward visitor)
  const concaveCardGeo = useMemo(() => {
    const segArc = (Math.PI / count) * 0.86
    const geo = new THREE.CylinderGeometry(
      WALL_RADIUS,
      WALL_RADIUS,
      2.12,
      10,
      1,
      true,
      Math.PI - segArc * 0.5,
      segArc
    )
    // Shift cylinder surface to local origin z = 0 and flip inward with un-mirrored UVs
    geo.scale(-1, 1, 1)
    geo.translate(0, 0, WALL_RADIUS)
    const uvAttr = geo.attributes.uv
    if (uvAttr) {
      for (let i = 0; i < uvAttr.count; i++) {
        uvAttr.setX(i, 1 - uvAttr.getX(i))
      }
      uvAttr.needsUpdate = true
    }
    return geo
  }, [count])

  useEffect(() => () => concaveCardGeo.dispose(), [concaveCardGeo])

  useFrame((_, rawDelta) => {
    if (!useAppStore.getState().isInsidePos04) return
    const dt = Math.min(rawDelta, 0.05)
    // Smooth continuous conveyor flow along the strict [-90°, +90°] concave arc
    const speed = rowHovered ? 0.008 : 0.036
    phaseRef.current = (phaseRef.current + dt * speed * direction) % 1

    for (let idx = 0; idx < items.length; idx++) {
      const grp = cardRefs.current[idx]
      if (!grp) continue

      const u = (((idx / count) + phaseRef.current) % 1 + 1) % 1
      // Map u in [0, 1) strictly to [-PI/2, +PI/2] (-90° Left to +90° Right)
      const theta = -Math.PI * 0.5 + u * Math.PI
      const isHov = hoveredId === items[idx].id
      const r = isHov ? WALL_RADIUS - 0.85 : WALL_RADIUS

      const x = Math.sin(theta) * r
      const z = ARC_CENTER_Z - Math.cos(theta) * r

      grp.position.set(x, 0, z)
      // Face inward directly toward the visitor at (0, y, ARC_CENTER_Z)
      grp.rotation.set(0, -theta, 0)

      // Smooth fade at extreme ±90° ends so cards wrap seamlessly without popping
      const edgeFade =
        THREE.MathUtils.smoothstep(u, 0.0, 0.065) *
        (1 - THREE.MathUtils.smoothstep(u, 0.935, 1.0))
      const mat = matRefs.current[idx]
      if (mat) {
        mat.opacity = edgeFade
      }
    }
  })

  void poolVersion

  return (
    <group position={[0, rowY, 0]}>
      {items.map((item, idx) => {
        const tex = Pos04TexturePool.getTexture(realm, item) ?? placeholderTex
        return (
          <group
            key={item.id}
            ref={(el) => {
              cardRefs.current[idx] = el
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              setHoveredId(item.id)
              setRowHovered(true)
              document.body.style.cursor = 'pointer'
            }}
            onPointerOut={() => {
              setHoveredId((cur) => (cur === item.id ? null : cur))
              setRowHovered(false)
              document.body.style.cursor = 'auto'
            }}
            onClick={(e) => {
              e.stopPropagation()
              onSelect(item)
            }}
          >
            <mesh geometry={concaveCardGeo}>
              <meshBasicMaterial
                ref={(el) => {
                  matRefs.current[idx] = el
                }}
                map={tex}
                transparent
                opacity={1}
                side={THREE.DoubleSide}
                toneMapped={false}
                fog={false}
              />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

interface OverheadConveyorCardProps {
  item: Pos04SlotItem
  laneIndex: number
  slotInLane: number
  laneCount: number
  realm: RealmMode
  poolVersion: number
  onSelect: (item: Pos04SlotItem) => void
}

function OverheadConveyorCard({
  item,
  laneIndex,
  slotInLane,
  laneCount,
  realm,
  poolVersion,
  onSelect,
}: OverheadConveyorCardProps) {
  const meshRef = useRef<THREE.Mesh>(null)
  const isDivine = realm === 'divine'

  const fallbackTex = useMemo(
    () =>
      getFallbackTexture({
        key: `pos04_overhead_init:${realm}`,
        realm,
        variant: 'pos04',
        title: isDivine ? 'Celestial Stream' : 'Eclipse Stream',
        subtitle: 'OVERHEAD CONVEYOR',
        assetPath: `/public/assets/${realm}/pos04_gallery/`,
        width: 256,
        height: 144,
        seed: item.index,
      }),
    [realm, isDivine, item.index]
  )

  const tex = Pos04TexturePool.getTexture(realm, item) ?? fallbackTex
  void poolVersion

  const material = useMemo(
    () =>
      createEdgeFadeConveyorMaterial(
        tex,
        -12,
        CONVEYOR_SPAN * 0.48,
        isDivine ? '#D4AF37' : '#5CEEFF'
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isDivine]
  )

  useEffect(() => {
    material.uniforms.uMap.value = tex
  }, [material, tex])

  useEffect(() => () => material.dispose(), [material])

  const laneX = (laneIndex - 0.5) * 7.2
  const spacing = CONVEYOR_SPAN / laneCount

  useFrame((state) => {
    if (!meshRef.current) return
    const t = state.clock.getElapsedTime()
    const rawZ =
      ((slotInLane * spacing - t * 2.1) % CONVEYOR_SPAN + CONVEYOR_SPAN) % CONVEYOR_SPAN -
      CONVEYOR_SPAN * 0.5 -
      10
    meshRef.current.position.set(laneX, OVERHEAD_Y, rawZ)
  })

  return (
    <mesh
      ref={meshRef}
      rotation={[Math.PI / 2, 0, 0]}
      material={material}
      onClick={(e) => {
        e.stopPropagation()
        onSelect(item)
      }}
    >
      <planeGeometry args={[6.0, 3.38]} />
    </mesh>
  )
}

interface RearWaterfallProps {
  items: Pos04SlotItem[]
  realm: RealmMode
  poolVersion: number
  onSelect: (item: Pos04SlotItem) => void
}

/**
 * Rear 180° Cascading Photo Waterfall (behind the visitor when rotating 360° inside Pos 04):
 * - 7 vertical columns arranged on a spacious rear concave arc facing inward toward the camera.
 * - Photos continuously drift downward from top (+12.5) to bottom (-7.5) with soft edge fade,
 *   Hover Slow-Mo, and click-to-Lightbox 2K.
 */
function RearFallingPhotoWaterfall({ items, realm, poolVersion, onSelect }: RearWaterfallProps) {
  const COL_COUNT = 15
  const CARDS_PER_COL = 4
  const Y_MIN = -12.5
  const Y_MAX = 19.5
  const Y_SPAN = Y_MAX - Y_MIN
  const BASE_REAR_RADIUS = 31.0

  const [hoveredCol, setHoveredCol] = useState<number | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  // Deterministic pseudo-random helper so layout is organic & varied without jitter on re-render
  const hash01 = (n: number) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123
    return s - Math.floor(s)
  }

  const colOffsetsRef = useRef<number[]>(
    Array.from({ length: COL_COUNT }, (_, c) => hash01(c * 13 + 7))
  )
  const cardRefs = useRef<Array<THREE.Group | null>>([])
  const matRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([])

  const placeholderTex = useMemo(
    () =>
      getFallbackTexture({
        key: `pos04_rear:${realm}`,
        realm,
        variant: 'pos04',
        title: realm === 'divine' ? 'Falling Lotus Memories' : 'Falling Eclipse Memories',
        subtitle: 'POS 04 · 360° REAR WATERFALL',
        assetPath: `/public/assets/${realm}/pos04_gallery/`,
        width: 384,
        height: 216,
        seed: 77,
      }),
    [realm]
  )

  const columns = useMemo(() => {
    const safeItems = items.length > 0 ? items : []
    return Array.from({ length: COL_COUNT }, (_, colIdx) => {
      // 15 columns spanning right-to-left across rear concave arc (104°..256°, centered at 180° behind camera)
      const ratio = COL_COUNT > 1 ? colIdx / (COL_COUNT - 1) : 0.5
      const angleJitter = (hash01(colIdx * 19 + 3) - 0.5) * 0.035
      const angle = (104 + ratio * 152) * (Math.PI / 180) + angleJitter
      // Varied natural depth & soothing water-like falling speed per column
      const radius = BASE_REAR_RADIUS + (hash01(colIdx * 23 + 11) - 0.5) * 5.2
      const speed = 0.034 + hash01(colIdx * 31 + 5) * 0.028

      const cards = Array.from({ length: CARDS_PER_COL }, (_, slot) => {
        const flatIdx = colIdx * CARDS_PER_COL + slot
        const item = safeItems[flatIdx % Math.max(safeItems.length, 1)]
        // Randomize vertical gap between photos within each column so they fall naturally like water
        const gapJitter = (hash01(flatIdx * 41 + 17) - 0.5) * 0.14
        const baseT = (slot / CARDS_PER_COL + gapJitter + 1) % 1
        return { slot, item, flatIdx, baseT }
      })
      return { colIdx, angle, radius, speed, cards }
    })
  }, [items])

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)

    for (let c = 0; c < columns.length; c++) {
      const col = columns[c]
      const speedScale = hoveredCol === c ? 0.16 : 1.0
      colOffsetsRef.current[c] = (colOffsetsRef.current[c] + dt * col.speed * speedScale) % 1

      const x = Math.sin(col.angle) * col.radius
      const z = -Math.cos(col.angle) * col.radius

      for (let s = 0; s < col.cards.length; s++) {
        const card = col.cards[s]
        const grp = cardRefs.current[card.flatIdx]
        const mat = matRefs.current[card.flatIdx]
        if (!grp) continue

        const fallT = (card.baseT + colOffsetsRef.current[c]) % 1
        const y = Y_MAX - fallT * Y_SPAN

        grp.position.set(x, y, z)
        grp.rotation.set(0, -col.angle, 0)

        const isCardHovered = card.item && hoveredId === card.item.id
        const targetScale = isCardHovered ? 1.15 : 1.0
        grp.scale.setScalar(THREE.MathUtils.damp(grp.scale.x, targetScale, 8, dt))

        if (mat) {
          const edgeFade =
            THREE.MathUtils.smoothstep(fallT, 0.0, 0.11) *
            THREE.MathUtils.smoothstep(1.0 - fallT, 0.0, 0.11)
          mat.opacity = edgeFade * (isCardHovered ? 1.0 : 0.94)
        }
      }
    }
  })

  if (items.length === 0) return null

  return (
    <group>
      {columns.map((col) =>
        col.cards.map((card) => {
          if (!card.item) return null
          const item = card.item
          const tex = Pos04TexturePool.getTexture(realm, item) ?? placeholderTex
          void poolVersion
          return (
            <group
              key={`rear-${card.flatIdx}-${item.id}`}
              ref={(el) => {
                cardRefs.current[card.flatIdx] = el
              }}
              onPointerOver={(e) => {
                e.stopPropagation()
                setHoveredCol(col.colIdx)
                setHoveredId(item.id)
                document.body.style.cursor = 'pointer'
              }}
              onPointerOut={() => {
                setHoveredCol(null)
                setHoveredId(null)
                document.body.style.cursor = 'auto'
              }}
              onClick={(e) => {
                if (e.delta > 6) return
                e.stopPropagation()
                onSelect(item)
              }}
            >
              <mesh>
                <planeGeometry args={[4.3, 2.5]} />
                <meshBasicMaterial
                  ref={(el) => {
                    matRefs.current[card.flatIdx] = el
                  }}
                  map={tex}
                  transparent
                  opacity={0.94}
                  side={THREE.DoubleSide}
                  toneMapped={false}
                  fog={false}
                />
              </mesh>
            </group>
          )
        })
      )}
    </group>
  )
}

/**
 * POS 04 — The Lotus Reflective Chamber (Divine) / The Obsidian Reflective Chamber (Twilight)
 * - Strictly 180° Concave Half-Cylinder Panoramic Wall (-90° Left to +90° Right, NEVER wrapping 360° behind).
 * - Positioned comfortably forward ("agak ke depan", center front at z = -26.0) with ZERO pillars.
 * - 6 vertical rows flowing in alternating R->L and L->R directions, facing inward toward the visitor.
 * - Overhead flat horizontal conveyor stream + interactive WaterRippleShader reflective floor pool.
 */
export function Pos04ReflectiveChamber() {
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const currentPos = useAppStore((s) => s.currentPos)
  const isInsidePos04 = useAppStore((s) => s.isInsidePos04)
  const enterPos04Chamber = useAppStore((s) => s.enterPos04Chamber)
  const jumpToPos = useAppStore((s) => s.jumpToPos)
  const galleryData = useAppStore((s) => s.data.pos04Gallery)
  const setLightboxItem = useAppStore((s) => s.setLightboxItem)

  const [poolVersion, setPoolVersion] = useState(0)
  const [hoverEnterDoor, setHoverEnterDoor] = useState(false)
  const lotusRef = useRef<THREE.InstancedMesh>(null)
  const clockRef = useRef(0)

  useEffect(() => {
    setHoverEnterDoor(false)
  }, [isInsidePos04, currentPos, activeRealm])

  const isDivine = activeRealm === 'divine'
  const showGalleryInterior = isInsidePos04
  const shouldPreMountInterior = isInsidePos04 || (currentPos >= 3 && currentPos <= 5)
  const waterMat = useMemo(() => createWaterRippleMaterial(true), [])
  useEffect(() => () => waterMat.dispose(), [waterMat])

  useEffect(() => {
    const unsub = Pos04TexturePool.subscribe(() => {
      setPoolVersion((v) => v + 1)
    })
    return unsub
  }, [])

  useEffect(() => {
    const items = galleryData?.items ?? []
    if (items.length === 0) return
    const shouldLoad = isInsidePos04 || currentPos === 3 || currentPos === 4 || currentPos === 5
    if (shouldLoad) {
      Pos04TexturePool.activate(activeRealm, items)
    } else {
      Pos04TexturePool.disposePool()
    }
  }, [activeRealm, currentPos, isInsidePos04, galleryData])

  const { curvedRows, overheadItems } = useMemo(() => {
    const items = galleryData?.items ?? []
    const rows: Pos04SlotItem[][] = Array.from({ length: ROW_COUNT }, () => [])
    const overhead: Pos04SlotItem[] = []

    for (const item of items) {
      if (item.placement === 'curved_wall' && item.rowIndex >= 0 && item.rowIndex < ROW_COUNT) {
        rows[item.rowIndex].push(item)
      } else {
        overhead.push(item)
      }
    }
    return { curvedRows: rows, overheadItems: overhead }
  }, [galleryData])

  const lotusSeeds = useMemo(
    () =>
      Array.from({ length: LOTUS_COUNT }, (_, i) => {
        const a = -Math.PI * 0.5 + (i / LOTUS_COUNT) * Math.PI
        const r = 5.0 + (i % 6) * 2.4
        return {
          x: Math.sin(a) * r,
          z: ARC_CENTER_Z - Math.cos(a) * r,
          phase: i * 0.85,
          scale: 0.26 + (i % 4) * 0.08,
        }
      }),
    []
  )
  const dummy = useMemo(() => new THREE.Object3D(), [])

  useFrame((state) => {
    const elapsed = state.clock.getElapsedTime()
    clockRef.current = elapsed
    waterMat.uniforms.uTime.value = elapsed
    waterMat.uniforms.uIsDivine.value = isDivine ? 1.0 : 0.0

    if (lotusRef.current && isDivine && showGalleryInterior) {
      for (let i = 0; i < lotusSeeds.length; i++) {
        const s = lotusSeeds[i]
        dummy.position.set(
          s.x + Math.sin(elapsed * 0.35 + s.phase) * 0.25,
          FLOOR_Y + 0.08 + Math.sin(elapsed * 1.4 + s.phase) * 0.04,
          s.z + Math.cos(elapsed * 0.3 + s.phase) * 0.25
        )
        dummy.rotation.set(-Math.PI / 2, elapsed * 0.15 + s.phase, 0)
        dummy.scale.set(s.scale, s.scale * 0.75, 0.12)
        dummy.updateMatrix()
        lotusRef.current.setMatrixAt(i, dummy.matrix)
      }
      lotusRef.current.instanceMatrix.needsUpdate = true
    }
  })

  const handleWaterInteract = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    if (!e.uv) return
    waterMat.uniforms.uRippleCenter.value.set(e.uv.x, e.uv.y)
    waterMat.uniforms.uRippleTime.value = clockRef.current
  }

  const handleSelectItem = (item: Pos04SlotItem) => {
    const side = isDivine ? item.divine : item.twilight
    setLightboxItem({
      title: side.title[lang],
      subtitle: side.tag,
      caption:
        lang === 'id'
          ? `Koleksi Eksklusif Ruang Refleksi Cekung Pos 04 · Slot #${String(item.index).padStart(3, '0')}`
          : `Exclusive Pos 04 Concave Reflective Chamber Archive · Slot #${String(item.index).padStart(3, '0')}`,
      assetPath: side.path,
      realm: activeRealm,
      variant: 'pos04',
      slotIndex: item.index,
    })
  }

  const halfOverhead = Math.ceil(overheadItems.length / 2)

  return (
    <StationFocusGroup index={4}>
      {/* STAGE A: Floating 3D World-Space Gate Explanation (NOT glued to screen; sits cleanly between side pillars) */}
      {!isInsidePos04 && currentPos === 4 && (
        <Html
          transform
          distanceFactor={4.8}
          position={[0, 0.1, 16.0]}
          style={{ pointerEvents: 'auto' }}
        >
          <div className="spatial-info-veil w-[700px] text-center select-none space-y-5">
            <p className="borderless-eyebrow">
              POS 04 · {isDivine ? 'GERBANG THE LOTUS REFLECTIVE CHAMBER' : 'GERBANG THE OBSIDIAN REFLECTIVE CHAMBER'}
            </p>

            <h2 className="borderless-heading text-4xl font-bold">
              {isDivine ? 'The Lotus Reflective Chamber' : 'The Obsidian Reflective Chamber'}
            </h2>

            <div className="hairline-rule-center w-64 mx-auto" />

            <p className="borderless-body text-sm leading-relaxed">
              {lang === 'id'
                ? 'Di balik gerbang ini terbentang ruang galeri imersif tanpa henti berisi 100+ koleksi visual eksklusif Nephthya Anya — mulai dari siluet Back-View, pose Glass-Press, kain sheer & jubah terkoyak melayang, hingga render widescreen 16:9.'
                : 'Beyond this archway lies an endless panoramic gallery housing 100+ exclusive visual artworks of Nephthya Anya — spanning Back-View silhouettes, Glass-Press poses, floating sheer & tattered drapes, and 16:9 widescreen renders.'}
            </p>

            <div className="grid grid-cols-3 gap-4 pt-1 text-left">
              <div>
                <p className="borderless-eyebrow text-[10px]">01 · 180° WALL</p>
                <p className="borderless-body text-xs mt-1">
                  {lang === 'id'
                    ? '6 baris dinding cekung di depan Anda (84 slot unik) berputar berlawanan arah dengan Hover Slow-Mo.'
                    : '6 concave rows in front of you (84 unique slots) flowing in alternating directions with Hover Slow-Mo.'}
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
                    ? 'Kolam refleksi interaktif di bawah kaki dengan riak air dinamis & kebebasan menoleh 360°.'
                    : 'Interactive reflective water pool beneath your feet with live ripples & full 360° head-turn.'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-8 pt-3">
              <div
                className="relative"
                onMouseEnter={() => setHoverEnterDoor(true)}
                onMouseLeave={() => setHoverEnterDoor(false)}
              >
                <button
                  id="pos04-enter-btn"
                  type="button"
                  onClick={() => {
                    setHoverEnterDoor(false)
                    enterPos04Chamber()
                  }}
                  aria-label={lang === 'id' ? 'Masuk ke Ruangan Galeri' : 'Enter Photo Gallery Chamber'}
                  className="editorial-cta text-sm px-2.5 py-2"
                >
                  <DoorOpen className="h-5 w-5" />
                </button>

                {hoverEnterDoor && (
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-3 w-64 rounded-xl px-4 py-3 text-center shadow-2xl backdrop-blur-md transition-all duration-200"
                    style={{
                      background: isDivine
                        ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.94))'
                        : 'linear-gradient(145deg, rgba(16, 20, 38, 0.96), rgba(10, 12, 24, 0.94))',
                      border: isDivine
                        ? '1px solid rgba(184, 131, 20, 0.45)'
                        : '1px solid rgba(92, 238, 255, 0.4)',
                      color: isDivine ? '#2A1C13' : '#F8FAFF',
                    }}
                  >
                    <p
                      className="font-display text-[11px] font-bold tracking-[0.2em] uppercase"
                      style={{ color: isDivine ? '#9A6B12' : '#5CEEFF' }}
                    >
                      {lang === 'id' ? 'Masuk ke Ruangan Galeri' : 'Enter Photo Gallery'}
                    </p>
                    <p
                      className="mt-1 text-[11px] leading-relaxed"
                      style={{ color: isDivine ? '#4E3624' : '#CFD7EC' }}
                    >
                      {lang === 'id'
                        ? 'Klik pintu untuk masuk ke pameran foto 100+ koleksi 3D.'
                        : 'Click the door to enter the 100+ 3D photo exhibition.'}
                    </p>
                  </div>
                )}
              </div>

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
        </Html>
      )}

      {/* STAGE B: Gallery Interior — Pre-mounted near Pos 04 with visible={showGalleryInterior} for ZERO enter/exit lag */}
      {shouldPreMountInterior && (
        <group visible={showGalleryInterior}>
          {/* STRUCTURE 1: Strict 180° Concave Half-Cylinder Panoramic Wall (-90° Left to +90° Right, 6 Rows, Zero Pillars) */}
          <group>
            {curvedRows.map((rowItems, rowIndex) => (
              <PanoramicConcaveRow
                key={rowIndex}
                rowIndex={rowIndex}
                items={rowItems}
                realm={activeRealm}
                poolVersion={poolVersion}
                onSelect={handleSelectItem}
              />
            ))}
          </group>

          {/* STRUCTURE 1B: Rear 180° Top-to-Bottom Falling Photo Waterfall (visible when turning 360° behind) */}
          <RearFallingPhotoWaterfall
            items={galleryData?.items ?? []}
            realm={activeRealm}
            poolVersion={poolVersion}
            onSelect={handleSelectItem}
          />

          {/* STRUCTURE 2: Flat Overhead Horizontal Image Stream (16 unique slots, front-to-back) */}
          <group>
            {overheadItems.map((item, idx) => {
              const laneIndex = idx < halfOverhead ? 0 : 1
              const slotInLane = idx < halfOverhead ? idx : idx - halfOverhead
              const laneCount =
                laneIndex === 0 ? halfOverhead : Math.max(1, overheadItems.length - halfOverhead)
              return (
                <OverheadConveyorCard
                  key={item.id}
                  item={item}
                  laneIndex={laneIndex}
                  slotInLane={slotInLane}
                  laneCount={laneCount}
                  realm={activeRealm}
                  poolVersion={poolVersion}
                  onSelect={handleSelectItem}
                />
              )
            })}
          </group>

          {/* STRUCTURE 3: Interactive Reflective Water Floor Pool */}
          <mesh
            position={[0, FLOOR_Y, -12]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={waterMat}
            onPointerMove={handleWaterInteract}
            onClick={handleWaterInteract}
          >
            <circleGeometry args={[24.0, 64]} />
          </mesh>

          {/* Instanced Floating Golden Lotus Petals (Divine Mode) */}
          {isDivine && (
            <instancedMesh ref={lotusRef} args={[undefined, undefined, LOTUS_COUNT]} frustumCulled={false}>
              <circleGeometry args={[1, 6]} />
              <meshBasicMaterial color="#F0C45A" transparent opacity={0.78} side={THREE.DoubleSide} />
            </instancedMesh>
          )}
        </group>
      )}
    </StationFocusGroup>
  )
}
