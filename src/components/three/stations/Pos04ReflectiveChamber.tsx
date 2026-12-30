import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { createEdgeFadeConveyorMaterial } from '../../../shaders/EdgeFadeConveyorShader'
import { createWaterRippleMaterial } from '../../../shaders/WaterRippleShader'
import { useAppStore } from '../../../store/useAppStore'
import type { Pos04SlotItem, RealmMode } from '../../../types/data'
import { getFallbackTexture } from '../../../utils/FallbackTexture'
import { Pos04TexturePool } from '../../../utils/Pos04TexturePool'
import { StationFocusGroup } from './StationFocusGroup'

const WALL_RADIUS = 15.4
const ROW_COUNT = 6
const OVERHEAD_Y = 6.3
const FLOOR_Y = -5.5
const CONVEYOR_SPAN = 34
const LOTUS_COUNT = 28

interface CurvedRowProps {
  rowIndex: number
  items: Pos04SlotItem[]
  realm: RealmMode
  poolVersion: number
  onSelect: (item: Pos04SlotItem) => void
}

function PanoramicCurvedRow({ rowIndex, items, realm, poolVersion, onSelect }: CurvedRowProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [rowHovered, setRowHovered] = useState(false)
  const groupRef = useRef<THREE.Group>(null)
  const angleOffsetRef = useRef(0)

  // Rows 1,3,5 (0,2,4) move right-to-left (-1); Rows 2,4,6 (1,3,5) move left-to-right (+1)
  const direction = rowIndex % 2 === 0 ? -1 : 1
  const rowY = -3.85 + rowIndex * 1.54
  const cardArc = (Math.PI * 1.45) / Math.max(items.length, 1)

  const placeholderTex = useMemo(
    () =>
      getFallbackTexture({
        key: `pos04_loading:${realm}`,
        realm,
        variant: 'pos04',
        title: realm === 'divine' ? 'Loading Lotus Archive' : 'Loading Obsidian Archive',
        subtitle: 'POS 04 · LAZY STREAM',
        assetPath: `/public/assets/${realm}/pos04_gallery/`,
        width: 256,
        height: 144,
        seed: rowIndex + 1,
      }),
    [realm, rowIndex]
  )

  // Curved card geometry matching the half-cylinder curvature (faces inward toward camera)
  const curvedCardGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(
      WALL_RADIUS,
      WALL_RADIUS,
      1.32,
      10,
      1,
      true,
      -cardArc * 0.44,
      cardArc * 0.88
    )
    geo.scale(-1, 1, 1) // flip normals inward so texture renders cleanly on interior wall
    return geo
  }, [cardArc])

  useEffect(() => () => curvedCardGeo.dispose(), [curvedCardGeo])

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    // Hover Slow-Mo when inspecting any card in this row
    const speed = rowHovered ? 0.032 : 0.145
    angleOffsetRef.current += dt * speed * direction
    if (groupRef.current) {
      groupRef.current.rotation.y = angleOffsetRef.current
    }
  })

  // poolVersion triggers re-bind as lazy batches finish loading
  void poolVersion

  return (
    <group ref={groupRef} position={[0, rowY, 0]}>
      {items.map((item, idx) => {
        const theta = (idx / items.length) * Math.PI * 2
        const tex = Pos04TexturePool.getTexture(realm, item) ?? placeholderTex
        const isHovered = hoveredId === item.id

        return (
          <group
            key={item.id}
            rotation={[0, theta, 0]}
            scale={isHovered ? 0.965 : 1.0}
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
            <mesh geometry={curvedCardGeo}>
              <meshBasicMaterial
                map={tex}
                side={THREE.DoubleSide}
                toneMapped={false}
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
        0,
        CONVEYOR_SPAN * 0.48,
        isDivine ? '#D4AF37' : '#00F0FF'
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isDivine]
  )

  useEffect(() => {
    material.uniforms.uMap.value = tex
  }, [material, tex])

  useEffect(() => () => material.dispose(), [material])

  const laneX = (laneIndex - 0.5) * 6.4
  const spacing = CONVEYOR_SPAN / laneCount

  useFrame((state) => {
    if (!meshRef.current) return
    const t = state.clock.getElapsedTime()
    // Continuous front-to-back motion along +Z -> -Z overhead
    const rawZ = ((slotInLane * spacing - t * 2.1) % CONVEYOR_SPAN + CONVEYOR_SPAN) % CONVEYOR_SPAN - CONVEYOR_SPAN * 0.5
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
      <planeGeometry args={[5.4, 3.05]} />
    </mesh>
  )
}

/**
 * POS 04 — The Lotus Reflective Chamber (Divine) / The Obsidian Reflective Chamber (Twilight)
 * - Lazy-loads 100+ unique images via Pos04TexturePool only when near/inside Pos 04.
 * - Structure 1: Massive 180° Semi-Circular 6-Row Panoramic Wall (84 unique slots, alternating L/R).
 * - Structure 2: Flat Overhead Horizontal Image Stream (16 unique slots, front-to-back with EdgeFadeConveyorShader).
 * - Structure 3: Interactive WaterRippleShader floor pool + InstancedMesh lotus petals in Divine.
 */
export function Pos04ReflectiveChamber() {
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const currentPos = useAppStore((s) => s.currentPos)
  const isInsidePos04 = useAppStore((s) => s.isInsidePos04)
  const galleryData = useAppStore((s) => s.data.pos04Gallery)
  const setLightboxItem = useAppStore((s) => s.setLightboxItem)

  const [poolVersion, setPoolVersion] = useState(0)
  const lotusRef = useRef<THREE.InstancedMesh>(null)
  const clockRef = useRef(0)

  const isDivine = activeRealm === 'divine'
  const waterMat = useMemo(() => createWaterRippleMaterial(true), [])
  useEffect(() => () => waterMat.dispose(), [waterMat])

  // Subscribe & lazily activate Pos04TexturePool ONLY near/inside Pos 04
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
        const a = (i / LOTUS_COUNT) * Math.PI * 2
        const r = 3.2 + (i % 6) * 1.9
        return {
          x: Math.cos(a) * r,
          z: Math.sin(a) * r,
          phase: i * 0.85,
          scale: 0.24 + (i % 4) * 0.08,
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

    if (lotusRef.current && isDivine) {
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
          ? `Koleksi Eksklusif Ruang Refleksi Pos 04 · Slot #${String(item.index).padStart(3, '0')}`
          : `Exclusive Pos 04 Reflective Chamber Archive · Slot #${String(item.index).padStart(3, '0')}`,
      assetPath: side.path,
      realm: activeRealm,
      variant: 'pos04',
      slotIndex: item.index,
    })
  }

  const halfOverhead = Math.ceil(overheadItems.length / 2)

  return (
    <StationFocusGroup index={4}>
      {/* Monumental Chamber Entrance Gate (visible from Pos 04 Gate Dashboard) */}
      <group position={[0, 0, 14.5]}>
        <mesh position={[-5.2, 0, 0]}>
          <cylinderGeometry args={[0.38, 0.48, 12.5, 14]} />
          <meshStandardMaterial
            color={isDivine ? '#FFF3E4' : '#0E0A1A'}
            emissive={isDivine ? '#D4AF37' : '#00F0FF'}
            emissiveIntensity={0.45}
            metalness={0.82}
            roughness={0.22}
          />
        </mesh>
        <mesh position={[5.2, 0, 0]}>
          <cylinderGeometry args={[0.38, 0.48, 12.5, 14]} />
          <meshStandardMaterial
            color={isDivine ? '#FFF3E4' : '#0E0A1A'}
            emissive={isDivine ? '#D4AF37' : '#FF2A85'}
            emissiveIntensity={0.45}
            metalness={0.82}
            roughness={0.22}
          />
        </mesh>
        <mesh position={[0, 5.6, 0]}>
          <torusGeometry args={[5.2, 0.16, 16, 64, Math.PI]} />
          <meshStandardMaterial
            color={isDivine ? '#F6D365' : '#00F0FF'}
            emissive={isDivine ? '#D4AF37' : '#00F0FF'}
            emissiveIntensity={0.75}
            metalness={0.88}
            roughness={0.18}
          />
        </mesh>
      </group>

      {/* STRUCTURE 1: Massive 6-Layer Semi-Circular 180° Panoramic Wall (84 unique slots) */}
      <group>
        {curvedRows.map((rowItems, rowIndex) => (
          <PanoramicCurvedRow
            key={rowIndex}
            rowIndex={rowIndex}
            items={rowItems}
            realm={activeRealm}
            poolVersion={poolVersion}
            onSelect={handleSelectItem}
          />
        ))}
      </group>

      {/* STRUCTURE 2: Flat Overhead Horizontal Image Stream (16 unique slots, front-to-back) */}
      <group>
        {overheadItems.map((item, idx) => {
          const laneIndex = idx < halfOverhead ? 0 : 1
          const slotInLane = idx < halfOverhead ? idx : idx - halfOverhead
          const laneCount = laneIndex === 0 ? halfOverhead : Math.max(1, overheadItems.length - halfOverhead)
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
        position={[0, FLOOR_Y, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={waterMat}
        onPointerMove={handleWaterInteract}
        onClick={handleWaterInteract}
      >
        <circleGeometry args={[18.5, 64]} />
      </mesh>

      {/* Instanced Floating Golden Lotus Petals (Divine Mode) */}
      {isDivine && (
        <instancedMesh ref={lotusRef} args={[undefined, undefined, LOTUS_COUNT]} frustumCulled={false}>
          <circleGeometry args={[1, 6]} />
          <meshBasicMaterial color="#F6D365" transparent opacity={0.78} side={THREE.DoubleSide} />
        </instancedMesh>
      )}
    </StationFocusGroup>
  )
}
