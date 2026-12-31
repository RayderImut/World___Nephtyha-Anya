import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import gsap from 'gsap'
import { Moon, Sun } from 'lucide-react'
import * as THREE from 'three'
import { createGodRaysMaterial } from '../../shaders/GodRaysShader'
import { useAppStore } from '../../store/useAppStore'
import { REALM_ASSETS } from '../../utils/AssetRegistry'
import { CharacterDepthPlane } from './CharacterDepthPlane'

const HALF_PI = Math.PI / 2

interface MeteorSeed {
  startX: number
  startY: number
  startZ: number
  vx: number
  vy: number
  vz: number
  quat: THREE.Quaternion
  speed: number
  phase: number
  length: number
  color: string
}

/**
 * Multi-Directional Panoramic 3D Meteor Shower (84 meteors streaking from all directions:
 * back-to-front, front-to-back, right-to-left, and left-to-right across the high sky & ±90° sides,
 * while staying cleanly above/behind/outside the Dashboard portal images).
 */
function TwilightMeteorShower() {
  const meteorRefs = useRef<Array<THREE.Group | null>>([])

  const meteors = useMemo<MeteorSeed[]>(() => {
    const downAxis = new THREE.Vector3(0, -1, 0)
    const dirVec = new THREE.Vector3()
    const palette = ['#FF5CA8', '#6CF2FF', '#C084FC', '#F4F8FF', '#38BDF8']

    return Array.from({ length: 84 }, (_, i) => {
      const pattern = i % 4
      const u = ((i * 0.61803398875) % 1) * 2 - 1 // [-1, 1]
      let startX = 0
      let startY = 26
      let startZ = -48
      let vx = 0
      let vy = -18
      let vz = -50

      if (pattern === 0) {
        // Back-to-front: launch from behind/above viewer (+Z) forward into the distant -Z horizon
        startX = u * 64
        const isCenter = Math.abs(startX) < 26
        startY = isCenter ? 24 + (i % 6) * 3.4 : 16 + (i % 8) * 3.4
        startZ = 8 + (i % 7) * 4.0
        vx = u * (6 + (i % 4) * 2.0)
        vy = -(14 + (i % 5) * 2.4)
        vz = -(64 + (i % 5) * 7.0)
      } else if (pattern === 1) {
        // Front-to-back: launch from distant -Z sky sweeping forward (+Z) behind portals
        const theta = u * Math.PI * 0.58
        const dist = 62 + (i % 5) * 6.0
        startX = Math.sin(theta) * dist
        startY = 22 + (i % 6) * 3.5
        startZ = -Math.cos(theta) * dist - 16
        vx = -Math.sign(startX || 1) * (4 + (i % 3) * 1.8)
        vy = -(20 + (i % 5) * 2.2)
        vz = 26 + (i % 4) * 3.0
      } else if (pattern === 2) {
        // Right-to-left diagonal across the wide rear/side sky
        startX = 32 + (i % 7) * 6.5
        startY = 20 + (i % 6) * 3.6
        startZ = -34 - (i % 7) * 5.8
        vx = -(46 + (i % 5) * 6.5)
        vy = -(18 + (i % 5) * 2.4)
        vz = (u * 10)
      } else {
        // Left-to-right diagonal across the wide rear/side sky
        startX = -(32 + (i % 7) * 6.5)
        startY = 20 + (i % 6) * 3.6
        startZ = -34 - (i % 7) * 5.8
        vx = 46 + (i % 5) * 6.5
        vy = -(18 + (i % 5) * 2.4)
        vz = (u * 10)
      }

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
        speed: 0.34 + (i % 6) * 0.1,
        phase: (i * 0.173) % 1.28,
        length: 5.2 + (i % 5) * 1.8,
        color: palette[i % palette.length],
      }
    })
  }, [])

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    for (let i = 0; i < meteors.length; i++) {
      const grp = meteorRefs.current[i]
      if (!grp) continue
      const m = meteors[i]
      const cycle = (t * m.speed + m.phase) % 1.28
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
      const fadeScale = Math.sin(cycle * Math.PI)
      grp.scale.set(1, Math.max(0.14, fadeScale), 1)
    }
  })

  return (
    <group>
      {meteors.map((m, idx) => (
        <group
          key={`meteor-${idx}`}
          ref={(el) => {
            meteorRefs.current[idx] = el
          }}
          quaternion={m.quat}
        >
          <mesh position={[0, -m.length * 0.5, 0]}>
            <sphereGeometry args={[0.18, 8, 8]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.015, 0.12, m.length, 6]} />
            <meshBasicMaterial
              color={m.color}
              transparent
              opacity={0.9}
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
 * Pure-white falling stars leaving short, sharply tapered golden-yellow trails behind them
 * in the background sky (z = -25..-58) when hovering Mode Divine on the Dashboard.
 * Rendered in 2 GPU draw calls (Points + InstancedMesh tapered cones) for zero FPS cost.
 */
function DivineStarlightRain() {
  const count = 135
  const pointsRef = useRef<THREE.Points>(null)
  const trailsRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const { starPositions, speeds, trailLengths } = useMemo(() => {
    const sPos = new Float32Array(count * 3)
    const spd = new Float32Array(count)
    const tLen = new Float32Array(count)

    for (let i = 0; i < count; i++) {
      const angle = ((i / count) - 0.5) * Math.PI * 1.15 + ((i * 7) % 11) * 0.015
      const dist = 25 + (i % 7) * 5.2
      sPos[i * 3] = Math.sin(angle) * dist
      sPos[i * 3 + 1] = -8 + ((i * 17.3) % 44)
      sPos[i * 3 + 2] = -Math.cos(angle) * dist
      spd[i] = 4.2 + (i % 5) * 1.25
      // Short, refined tapered golden streak (0.95..1.55 — not overly long)
      tLen[i] = 0.95 + (i % 4) * 0.2
    }
    return { starPositions: sPos, speeds: spd, trailLengths: tLen }
  }, [])

  useFrame((_, rawDelta) => {
    const pts = pointsRef.current
    const trl = trailsRef.current
    if (!pts || !trl) return
    const dt = Math.min(rawDelta, 0.05)

    const sAttr = pts.geometry.getAttribute('position') as THREE.BufferAttribute
    const sArr = sAttr.array as Float32Array

    for (let i = 0; i < count; i++) {
      let y = sArr[i * 3 + 1] - speeds[i] * dt
      if (y < -12) y = 34
      sArr[i * 3 + 1] = y

      const len = trailLengths[i]
      // Cone points upward (+Y) so its wide base sits right behind the falling white star and tapers sharply upward
      dummy.position.set(sArr[i * 3], y + len * 0.5, sArr[i * 3 + 2])
      dummy.scale.set(1, len, 1)
      dummy.updateMatrix()
      trl.setMatrixAt(i, dummy.matrix)
    }
    sAttr.needsUpdate = true
    trl.instanceMatrix.needsUpdate = true
  })

  return (
    <group>
      {/* Pure-White Falling Star Heads */}
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#FFFFFF"
          size={0.34}
          transparent
          opacity={0.95}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Short, Sharply Tapered Golden-Yellow Trailing Needles (Single InstancedMesh Draw Call) */}
      <instancedMesh ref={trailsRef} args={[undefined, undefined, count]} frustumCulled={false}>
        <coneGeometry args={[0.048, 1.0, 4]} />
        <meshBasicMaterial
          color="#F6C84C"
          transparent
          opacity={0.68}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </instancedMesh>
    </group>
  )
}

/**
 * Radiant Golden-Yellow 3D Sun + Drifting Soft 3D Sky Clouds high above the Dashboard
 * when hovering/aiming at Mode Divine.
 */
function DivineSkySunAndClouds() {
  const haloRef = useRef<THREE.Mesh>(null)
  const cloudRefs = useRef<Array<THREE.Group | null>>([])

  const clouds = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        baseX: -62 + i * 11.4 + ((i % 3) - 1) * 2.5,
        y: 15.5 + (i % 4) * 3.4,
        z: -42 - (i % 5) * 6.5,
        scale: 1.45 + (i % 4) * 0.48,
        speed: 0.75 + (i % 4) * 0.24,
      })),
    []
  )

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const t = state.clock.getElapsedTime()
    if (haloRef.current) {
      haloRef.current.rotation.z = t * 0.14
      const pulse = 1 + Math.sin(t * 1.4) * 0.05
      haloRef.current.scale.setScalar(pulse)
    }
    for (let i = 0; i < clouds.length; i++) {
      const grp = cloudRefs.current[i]
      if (!grp) continue
      const c = clouds[i]
      grp.position.x += c.speed * dt
      if (grp.position.x > 68) {
        grp.position.x = -68
      }
      grp.position.y = c.y + Math.sin(t * 0.45 + i) * 0.35
    }
  })

  return (
    <group>
      {/* High Golden-Yellow 3D Sun */}
      <group position={[8, 22.5, -52]}>
        {/* Bright Solar Core */}
        <mesh>
          <sphereGeometry args={[4.2, 24, 24]} />
          <meshBasicMaterial color="#FFE169" />
        </mesh>
        {/* Warm Inner Corona */}
        <mesh>
          <sphereGeometry args={[6.1, 24, 24]} />
          <meshBasicMaterial
            color="#FFD046"
            transparent
            opacity={0.34}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        {/* Wide Soft Golden Halo */}
        <mesh ref={haloRef}>
          <ringGeometry args={[5.8, 10.2, 48]} />
          <meshBasicMaterial
            color="#FFF2B2"
            transparent
            opacity={0.28}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* Drifting 3D Fluffy Sky Clouds */}
      {clouds.map((c, idx) => (
        <group
          key={`divine-cloud-${idx}`}
          ref={(el) => {
            cloudRefs.current[idx] = el
          }}
          position={[c.baseX, c.y, c.z]}
          scale={c.scale}
        >
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[2.1, 12, 10]} />
            <meshBasicMaterial color="#FFFDF7" transparent opacity={0.86} depthWrite={false} />
          </mesh>
          <mesh position={[-2.0, -0.35, 0.2]}>
            <sphereGeometry args={[1.55, 10, 10]} />
            <meshBasicMaterial color="#FFF8EA" transparent opacity={0.82} depthWrite={false} />
          </mesh>
          <mesh position={[2.15, -0.3, -0.1]}>
            <sphereGeometry args={[1.65, 10, 10]} />
            <meshBasicMaterial color="#FFF8EA" transparent opacity={0.82} depthWrite={false} />
          </mesh>
          <mesh position={[0.7, 0.65, -0.25]}>
            <sphereGeometry args={[1.45, 10, 10]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={0.88} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

interface BoulderSeed {
  x: number
  baseY: number
  z: number
  radius: number
  riseSpeed: number
  rotSpeedX: number
  rotSpeedY: number
  neonColor: string
  scaleVec: [number, number, number]
}

/**
 * Massive Dark Obsidian Meteor Boulders laced with glowing neon cyan, magenta & violet energy veins
 * slowly rising and tumbling in the Twilight background sky.
 */
function TwilightNeonObsidianBoulders() {
  const boulderRefs = useRef<Array<THREE.Group | null>>([])

  const boulders = useMemo<BoulderSeed[]>(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        // Place across left, right, and high-center sky for dramatic depth without obscuring text
        const side = i % 2 === 0 ? -1 : 1
        const xSpread = i % 5 === 0 ? ((i * 7) % 24) - 12 : side * (14 + ((i * 9) % 34))
        const neonPalette = ['#5CEEFF', '#FF4D9A', '#A855F7']
        return {
          x: xSpread,
          baseY: -12 + (i * 3.8) % 44,
          z: -34 - (i % 6) * 6.5,
          radius: 1.85 + (i % 4) * 0.72,
          riseSpeed: 0.55 + (i % 5) * 0.18,
          rotSpeedX: (i % 2 === 0 ? 1 : -1) * (0.12 + (i % 4) * 0.04),
          rotSpeedY: (i % 3 === 0 ? 1 : -1) * (0.16 + (i % 3) * 0.05),
          neonColor: neonPalette[i % neonPalette.length],
          scaleVec: [
            0.85 + (i % 3) * 0.18,
            0.78 + ((i + 1) % 3) * 0.16,
            0.88 + ((i + 2) % 3) * 0.15,
          ],
        }
      }),
    []
  )

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    for (let i = 0; i < boulders.length; i++) {
      const grp = boulderRefs.current[i]
      if (!grp) continue
      const b = boulders[i]
      grp.position.y += b.riseSpeed * dt
      if (grp.position.y > 34) {
        grp.position.y = -14
      }
      grp.rotation.x += b.rotSpeedX * dt
      grp.rotation.y += b.rotSpeedY * dt
    }
  })

  return (
    <group>
      {boulders.map((b, idx) => (
        <group
          key={`obsidian-boulder-${idx}`}
          ref={(el) => {
            boulderRefs.current[idx] = el
          }}
          position={[b.x, b.baseY, b.z]}
          scale={b.scaleVec}
        >
          {/* Solid Dark Black Obsidian Rock */}
          <mesh>
            <dodecahedronGeometry args={[b.radius, 0]} />
            <meshStandardMaterial
              color="#070912"
              emissive={b.neonColor}
              emissiveIntensity={0.08}
              roughness={0.55}
              metalness={0.4}
            />
          </mesh>
          {/* Glowing Neon Energy Crack / Edge Aura */}
          <mesh scale={1.035}>
            <dodecahedronGeometry args={[b.radius, 0]} />
            <meshBasicMaterial
              color={b.neonColor}
              wireframe
              transparent
              opacity={0.78}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      ))}
    </group>
  )
}

const ARC_RADIUS = 22.0
const CONTENT_RADIUS = 21.2
const WING_ANGLE = 0.56 // ~32 deg left & right along the concave arc

/**
 * Phase 2: Spacious Concave 180° Semi-Circle 3D Split-Selection Dashboard
 * - Boards are pushed comfortably forward (R = 17.5) and curved into a full 180° concave
 *   semi-circle (-90° left to +90° right) facing inward toward the user.
 * - Calibrated, non-slippery horizontal drag sensitivity (±90° pan) with crisp damping.
 * - Strict Double-Click ONLY to enter a realm: single-click or click-and-drag never triggers entry.
 * - Aiming UP / hovering Divine transitions the 3D world to bright luminous white-gold.
 * - Aiming DOWN / hovering Twilight transitions the 3D world to dark moonlit obsidian + high-sky meteors.
 */
export function DashboardPortal3D() {
  const { camera } = useThree()
  const phase = useAppStore((s) => s.phase)
  const lang = useAppStore((s) => s.lang)
  const hoveredRealm = useAppStore((s) => s.hoveredDashboardRealm)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const cinemaModeActive = useAppStore((s) => s.cinemaModeActive)
  const setHoveredDashboardRealm = useAppStore((s) => s.setHoveredDashboardRealm)
  const startRealmTransition = useAppStore((s) => s.startRealmTransition)
  const setTransitionProgress = useAppStore((s) => s.setTransitionProgress)
  const completeRealmTransition = useAppStore((s) => s.completeRealmTransition)

  const divineGroupRef = useRef<THREE.Group>(null)
  const twilightGroupRef = useRef<THREE.Group>(null)
  const divinePreviewRef = useRef<THREE.Group>(null)
  const twilightPreviewRef = useRef<THREE.Group>(null)
  const constructRef = useRef<THREE.Group>(null)
  const camYRef = useRef({ y: 1.7, z: 0 })

  // Calibrated ±90° Left/Right & Up/Down manual drag-only panning state (never follows free cursor)
  const yawRef = useRef(0)
  const targetYawRef = useRef(0)
  const pitchRef = useRef(0)
  const targetPitchRef = useRef(0)
  const isDraggingRef = useRef(false)
  const didDragRef = useRef(false)
  const dragStartXRef = useRef(0)
  const dragStartYRef = useRef(0)
  const lastPointerXRef = useRef(0)
  const lastPointerYRef = useRef(0)
  const touchStartXRef = useRef(0)
  const touchStartYRef = useRef(0)
  const eulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'))

  const godRaysMat = useMemo(() => createGodRaysMaterial('#FCE7B2', 0.28), [])
  useEffect(() => () => godRaysMat.dispose(), [godRaysMat])

  const [lockedRealm, setLockedRealmState] = useState<'divine' | 'twilight' | null>(null)
  const lockedRealmRef = useRef<'divine' | 'twilight' | null>(null)

  const setLockedRealm = (realm: 'divine' | 'twilight' | null) => {
    lockedRealmRef.current = realm
    setLockedRealmState(realm)
    if (realm) {
      setHoveredDashboardRealm(realm)
    }
    window.dispatchEvent(new CustomEvent('nephthya:dashboard-lock-change', { detail: { realm } }))
  }

  const handleRealmHover = (realm: 'divine' | 'twilight') => {
    if (useAppStore.getState().cinemaModeActive) return
    if (lockedRealmRef.current !== null) return
    if (useAppStore.getState().hoveredDashboardRealm !== realm) {
      setHoveredDashboardRealm(realm)
    }
  }

  const handleRealmSingleClick = (realm: 'divine' | 'twilight') => {
    if (didDragRef.current || useAppStore.getState().cinemaModeActive) return
    setLockedRealm(realm)
  }

  const handleRealmDoubleClick = (realm: 'divine' | 'twilight') => {
    if (didDragRef.current || useAppStore.getState().cinemaModeActive) return
    setLockedRealm(null)
    startRealmTransition(realm)
  }

  // Track vertical aim (Up -> Divine, Down -> Twilight, unless locked) + strictly manual click-and-drag pan/tilt
  useEffect(() => {
    if (phase !== 'DASHBOARD_PORTAL') {
      setLockedRealm(null)
      return
    }

    const onUnlock = () => setLockedRealm(null)
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && lockedRealmRef.current !== null) {
        setLockedRealm(null)
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      if (useAppStore.getState().cinemaModeActive) return
      const target = e.target as HTMLElement | null
      if (target?.closest('button, a, input')) return
      isDraggingRef.current = true
      didDragRef.current = false
      dragStartXRef.current = e.clientX
      dragStartYRef.current = e.clientY
      lastPointerXRef.current = e.clientX
      lastPointerYRef.current = e.clientY
    }

    const onPointerMove = (e: PointerEvent) => {
      if (useAppStore.getState().cinemaModeActive) return
      if (lockedRealmRef.current === null) {
        const ny = e.clientY / Math.max(window.innerHeight, 1)
        if (ny < 0.44) {
          if (useAppStore.getState().hoveredDashboardRealm !== 'divine') {
            setHoveredDashboardRealm('divine')
          }
        } else if (ny > 0.56) {
          if (useAppStore.getState().hoveredDashboardRealm !== 'twilight') {
            setHoveredDashboardRealm('twilight')
          }
        }
      }

      if (!isDraggingRef.current) return
      if (
        !didDragRef.current &&
        Math.hypot(e.clientX - dragStartXRef.current, e.clientY - dragStartYRef.current) > 6
      ) {
        didDragRef.current = true
      }

      // Calibrated steady sensitivity (not slippery) — both horizontal & vertical drag-only
      const rawSens = useAppStore.getState().lookSensitivity
      const calibratedSens = THREE.MathUtils.clamp(rawSens, 0.5, 1.35)
      const dx = e.clientX - lastPointerXRef.current
      const dy = e.clientY - lastPointerYRef.current
      lastPointerXRef.current = e.clientX
      lastPointerYRef.current = e.clientY
      targetYawRef.current = THREE.MathUtils.clamp(
        targetYawRef.current + dx * 0.0024 * calibratedSens,
        -HALF_PI,
        HALF_PI
      )
      targetPitchRef.current = THREE.MathUtils.clamp(
        targetPitchRef.current + dy * 0.0022 * calibratedSens,
        -0.36,
        0.52
      )
    }

    const onPointerUp = () => {
      isDraggingRef.current = false
    }

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 0) return
      didDragRef.current = false
      dragStartXRef.current = e.touches[0].clientX
      dragStartYRef.current = e.touches[0].clientY
      touchStartXRef.current = e.touches[0].clientX
      touchStartYRef.current = e.touches[0].clientY
    }

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0) return
      const tx = e.touches[0].clientX
      const ty = e.touches[0].clientY
      if (!didDragRef.current && Math.hypot(tx - dragStartXRef.current, ty - dragStartYRef.current) > 6) {
        didDragRef.current = true
      }
      const rawSens = useAppStore.getState().lookSensitivity
      const calibratedSens = THREE.MathUtils.clamp(rawSens, 0.5, 1.35)
      const dx = tx - touchStartXRef.current
      const dy = ty - touchStartYRef.current
      touchStartXRef.current = tx
      touchStartYRef.current = ty
      targetYawRef.current = THREE.MathUtils.clamp(
        targetYawRef.current + dx * 0.0024 * calibratedSens,
        -HALF_PI,
        HALF_PI
      )
      targetPitchRef.current = THREE.MathUtils.clamp(
        targetPitchRef.current + dy * 0.0022 * calibratedSens,
        -0.36,
        0.52
      )
    }

    window.addEventListener('nephthya:dashboard-unlock', onUnlock)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    window.addEventListener('mouseleave', onPointerUp)
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })

    return () => {
      window.removeEventListener('nephthya:dashboard-unlock', onUnlock)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      window.removeEventListener('mouseleave', onPointerUp)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
    }
  }, [phase, setHoveredDashboardRealm])

  useEffect(() => {
    if (phase === 'DASHBOARD_PORTAL') {
      camYRef.current = { y: 2.3, z: 3.6 }
      yawRef.current = 0
      targetYawRef.current = 0
      pitchRef.current = 0
      targetPitchRef.current = 0
      camera.position.set(0, 2.3, 3.6)
      camera.rotation.set(0, 0, 0)
      const arrival = gsap.to(camYRef.current, {
        y: 1.7,
        z: 0,
        duration: 0.9,
        ease: 'power2.out',
      })

      let returning = false
      const onReturnToCover = () => {
        if (returning) return
        returning = true
        setLockedRealm(null)
        targetYawRef.current = 0
        targetPitchRef.current = 0
        window.setTimeout(() => {
          window.dispatchEvent(
            new CustomEvent('nephthya:portal-veil', { detail: { direction: 'to-cover' } })
          )
        }, 360)
        // Smoothly pull backward into the glowing portal before emerging into Cover
        gsap.to(camYRef.current, {
          y: 2.45,
          z: 11.5,
          duration: 0.96,
          ease: 'power3.in',
          onComplete: () => {
            useAppStore.getState().setPhase('COVER_360')
          },
        })
      }

      window.addEventListener('nephthya:return-to-cover', onReturnToCover)
      return () => {
        arrival.kill()
        window.removeEventListener('nephthya:return-to-cover', onReturnToCover)
      }
    }

    if (phase === 'TRANSITION_3S') {
      targetYawRef.current = 0
      targetPitchRef.current = 0
      const stateProxy = { t: 0 }
      const tl = gsap.timeline({
        onComplete: () => {
          completeRealmTransition()
        },
      })

      tl.to(
        stateProxy,
        {
          t: 1,
          duration: 3.0,
          ease: 'power2.inOut',
          onUpdate: () => {
            setTransitionProgress(stateProxy.t)
          },
        },
        0
      )

      tl.to(
        camYRef.current,
        {
          y: 12,
          z: 0,
          duration: 3.0,
          ease: 'power3.inOut',
        },
        0
      )

      return () => {
        tl.kill()
      }
    }
  }, [phase, camera, setTransitionProgress, completeRealmTransition])

  // Automated Cinema POV Dashboard Intro:
  // Regardless of where the user pressed VIDEO POV, always advance into the Dashboard first,
  // perform 1st click (lock & swap portrait to "after" state + aim at chosen realm),
  // then perform 2nd click to enter the portal into SPATIAL_TOUR.
  useEffect(() => {
    if (phase !== 'DASHBOARD_PORTAL' || !cinemaModeActive) return

    const targetRealm = useAppStore.getState().activeRealm
    setLockedRealm(null)
    setHoveredDashboardRealm(null)

    camYRef.current = { y: 2.35, z: 4.2 }
    yawRef.current = 0
    targetYawRef.current = 0
    pitchRef.current = 0
    targetPitchRef.current = 0
    camera.position.set(0, 2.35, 4.2)
    camera.rotation.set(0, 0, 0)

    const approach = gsap.to(camYRef.current, {
      y: 1.7,
      z: 0,
      duration: 0.95,
      ease: 'power2.out',
    })

    // 1st click: lock & highlight the chosen realm (swaps portrait before -> after)
    const lockTimer = window.setTimeout(() => {
      if (!useAppStore.getState().cinemaModeActive) return
      setLockedRealm(targetRealm)
      targetPitchRef.current = targetRealm === 'divine' ? 0.18 : -0.16
    }, 1150)

    // 2nd click: enter the portal into the chosen realm
    const enterTimer = window.setTimeout(() => {
      if (!useAppStore.getState().cinemaModeActive) return
      setLockedRealm(null)
      targetPitchRef.current = 0
      startRealmTransition(targetRealm)
    }, 2350)

    return () => {
      approach.kill()
      window.clearTimeout(lockTimer)
      window.clearTimeout(enterTimer)
    }
  }, [phase, cinemaModeActive, camera, setHoveredDashboardRealm, startRealmTransition])

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const elapsed = state.clock.getElapsedTime()
    godRaysMat.uniforms.uTime.value = elapsed

    const isTransitioning = phase === 'TRANSITION_3S'
    const tProg = useAppStore.getState().transitionProgress
    const previewTarget = isTransitioning ? activeRealm : lockedRealmRef.current ?? hoveredRealm

    // Strictly manual drag-driven yaw & pitch — zero automatic movement when moving cursor freely
    yawRef.current = THREE.MathUtils.damp(
      yawRef.current,
      isTransitioning ? 0 : targetYawRef.current,
      9.0,
      dt
    )
    const targetPitch = isTransitioning
      ? 0.14 * Math.sin(tProg * Math.PI)
      : targetPitchRef.current
    pitchRef.current = THREE.MathUtils.damp(pitchRef.current, targetPitch, 9.0, dt)

    camera.position.x = THREE.MathUtils.damp(camera.position.x, 0, 5, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, camYRef.current.y, 6, dt)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, camYRef.current.z, 6, dt)

    eulerRef.current.set(pitchRef.current, yawRef.current, 0, 'YXZ')
    camera.quaternion.setFromEuler(eulerRef.current)

    // Subtle radial focus on the 180° concave semi-circle bands (scale < 1 brings active arc slightly closer)
    if (divineGroupRef.current) {
      const targetScale = previewTarget === 'divine' ? 0.965 : previewTarget === 'twilight' ? 1.03 : 1.0
      divineGroupRef.current.scale.setScalar(
        THREE.MathUtils.damp(divineGroupRef.current.scale.x, targetScale, 6, dt)
      )
    }

    if (twilightGroupRef.current) {
      const targetScale = previewTarget === 'twilight' ? 0.965 : previewTarget === 'divine' ? 1.03 : 1.0
      twilightGroupRef.current.scale.setScalar(
        THREE.MathUtils.damp(twilightGroupRef.current.scale.x, targetScale, 6, dt)
      )
    }

    if (divinePreviewRef.current) {
      const targetScale = previewTarget === 'divine' ? 1 : 0.001
      divinePreviewRef.current.visible = previewTarget === 'divine' || divinePreviewRef.current.scale.x > 0.02
      divinePreviewRef.current.scale.setScalar(
        THREE.MathUtils.damp(divinePreviewRef.current.scale.x, targetScale, 5.5, dt)
      )
    }

    if (twilightPreviewRef.current) {
      const targetScale = previewTarget === 'twilight' ? 1 : 0.001
      twilightPreviewRef.current.visible = previewTarget === 'twilight' || twilightPreviewRef.current.scale.x > 0.02
      twilightPreviewRef.current.scale.setScalar(
        THREE.MathUtils.damp(twilightPreviewRef.current.scale.x, targetScale, 5.5, dt)
      )
    }

    if (constructRef.current && isTransitioning) {
      const emerge = THREE.MathUtils.smoothstep(tProg, 0.35, 0.96)
      constructRef.current.position.y = THREE.MathUtils.lerp(-8, 12, emerge)
      constructRef.current.scale.setScalar(0.35 + emerge * 0.65)
    }
  })

  const isDivineClicked =
    lockedRealm === 'divine' || (phase === 'TRANSITION_3S' && activeRealm === 'divine')
  const isTwilightClicked =
    lockedRealm === 'twilight' || (phase === 'TRANSITION_3S' && activeRealm === 'twilight')
  const divineIdle = isDivineClicked
    ? REALM_ASSETS.divine.dashboard_click
    : REALM_ASSETS.divine.dashboard_idle
  const twilightIdle = isTwilightClicked
    ? REALM_ASSETS.twilight.dashboard_click
    : REALM_ASSETS.twilight.dashboard_idle
  const pillarXs = [-24, -17, 17, 24]

  const wingX = Math.sin(WING_ANGLE) * CONTENT_RADIUS
  const wingZ = -Math.cos(WING_ANGLE) * CONTENT_RADIUS

  return (
    <group>
      {/* Live 3D World Preview: Divine Golden Sky Sun + Drifting Clouds + Falling Starlight Rain */}
      <group ref={divinePreviewRef} scale={0.001}>
        <DivineSkySunAndClouds />
        <DivineStarlightRain />
        <mesh position={[0, 7.5, -38]} material={godRaysMat}>
          <planeGeometry args={[58, 30]} />
        </mesh>
        {pillarXs.map((x, idx) => (
          <group key={`d-${idx}`} position={[x, 1.8, -32 - (idx % 2) * 6]}>
            <mesh>
              <cylinderGeometry args={[0.52, 0.66, 17, 16]} />
              <meshStandardMaterial color="#FFF6EC" metalness={0.25} roughness={0.35} />
            </mesh>
            <mesh position={[0, 8.6, 0]}>
              <cylinderGeometry args={[0.88, 0.54, 0.75, 16]} />
              <meshStandardMaterial color="#D4AF37" metalness={0.85} roughness={0.2} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 9.6, -36]}>
          <torusGeometry args={[7.8, 0.18, 16, 64, Math.PI]} />
          <meshStandardMaterial color="#F6D365" emissive="#D4AF37" emissiveIntensity={0.55} metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* Live 3D World Preview: Twilight Falling Meteors + Rising Neon-Veined Black Obsidian Meteor Boulders */}
      <group ref={twilightPreviewRef} scale={0.001}>
        <TwilightMeteorShower />
        <TwilightNeonObsidianBoulders />
      </group>

      {/* =====================================================================
          SPACIOUS CONCAVE 180° SEMI-CIRCLE 3D SPLIT-SELECTION BOARDS (R=22.0)
          Double-click ONLY to enter — single click or drag never triggers entry
         ===================================================================== */}
      {phase === 'DASHBOARD_PORTAL' && (
        <>
          {/* UPPER CONCAVE 180° SEMI-CIRCLE BAND: MODE DIVINE */}
          <group
            ref={divineGroupRef}
            position={[0, 6.1, 0]}
            onPointerOver={(e) => {
              e.stopPropagation()
              handleRealmHover('divine')
              document.body.style.cursor = 'grab'
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto'
            }}
            onClick={(e) => {
              e.stopPropagation()
              handleRealmSingleClick('divine')
            }}
            onDoubleClick={(e) => {
              e.stopPropagation()
              handleRealmDoubleClick('divine')
            }}
          >
            {/* Full 180° Concave Luminous Backdrop (-90° left to +90° right) */}
            <mesh>
              <cylinderGeometry args={[ARC_RADIUS, ARC_RADIUS, 5.8, 72, 1, true, HALF_PI, Math.PI]} />
              <meshBasicMaterial
                color="#FFF8E8"
                transparent
                opacity={hoveredRealm === 'divine' ? 0.44 : 0.24}
                side={THREE.BackSide}
                depthWrite={false}
              />
            </mesh>

            {/* Subtle Curved Golden Top & Bottom Hairline Borders */}
            <mesh position={[0, 2.9, 0]}>
              <cylinderGeometry args={[ARC_RADIUS - 0.12, ARC_RADIUS - 0.12, 0.048, 72, 1, true, HALF_PI, Math.PI]} />
              <meshBasicMaterial
                color="#D4AF37"
                transparent
                opacity={hoveredRealm === 'divine' ? 0.85 : 0.42}
                side={THREE.BackSide}
              />
            </mesh>
            <mesh position={[0, -2.9, 0]}>
              <cylinderGeometry args={[ARC_RADIUS - 0.12, ARC_RADIUS - 0.12, 0.048, 72, 1, true, HALF_PI, Math.PI]} />
              <meshBasicMaterial
                color="#D4AF37"
                transparent
                opacity={hoveredRealm === 'divine' ? 0.72 : 0.35}
                side={THREE.BackSide}
              />
            </mesh>

            {/* Center Character Depth Plane on the Concave Arc (Pop-Out Scale Slightly Exceeding Frame) */}
            <CharacterDepthPlane
              assetPath={divineIdle.path}
              realm="divine"
              title={divineIdle.title}
              subtitle={divineIdle.subtitle}
              width={12.8}
              height={7.2}
              position={[0, 0.55, -CONTENT_RADIUS + 0.4]}
              parallaxStrength={0.12}
              breathingAmplitude={0.04}
            />

            {/* Left Curved Wing Content */}
            <Html
              transform
              distanceFactor={11.2}
              position={[-wingX, 0, wingZ]}
              rotation={[0, WING_ANGLE, 0]}
              style={{ pointerEvents: 'auto' }}
            >
              <div
                id="dashboard-divine-panel"
                role="button"
                tabIndex={0}
                onMouseEnter={() => handleRealmHover('divine')}
                onClick={() => handleRealmSingleClick('divine')}
                onDoubleClick={() => handleRealmDoubleClick('divine')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') startRealmTransition('divine')
                }}
                className="w-[360px] text-left select-none space-y-2.5 cursor-grab active:cursor-grabbing"
              >
                <div className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.26em] uppercase text-[#B5830E]">
                  <Sun className="h-4 w-4" />
                  <span>MODE DIVINE</span>
                </div>
                <h2 className="font-display text-3xl font-bold tracking-[0.14em] uppercase text-[#2A1C13]">
                  Golden Dawn
                </h2>
                <p className="text-xs leading-relaxed text-[#4E3624]">
                  {lang === 'id'
                    ? 'Arahkan ke atas — Kuil fajar emas, cahaya mentari pagi & pesona ceria sang Dewi.'
                    : 'Aim upward — Golden dawn temple, morning sunlight & radiant goddess warmth.'}
                </p>
              </div>
            </Html>

            {/* Right Curved Wing Content */}
            <Html
              transform
              distanceFactor={11.2}
              position={[wingX, 0, wingZ]}
              rotation={[0, -WING_ANGLE, 0]}
              style={{ pointerEvents: 'auto' }}
            >
              <div
                role="button"
                tabIndex={0}
                onMouseEnter={() => handleRealmHover('divine')}
                onClick={() => handleRealmSingleClick('divine')}
                onDoubleClick={() => handleRealmDoubleClick('divine')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') startRealmTransition('divine')
                }}
                className="w-[340px] text-right select-none space-y-2.5 cursor-grab active:cursor-grabbing"
              >
                <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[#9A6B12]">
                  SACRED TEMPLE · SUNLIGHT
                </p>
                <p className="text-xs text-[#4E3624]">
                  {lang === 'id'
                    ? 'Gaun putih mutiara, rok sheer emas & ornamen surya.'
                    : 'Pearl-white silk, sheer golden drape & solar ornaments.'}
                </p>
                <p className="font-display text-sm font-bold tracking-[0.22em] uppercase text-[#B5830E] pt-1">
                  {lang === 'id' ? 'Klik 2x Masuk Divine →' : 'Double-Click to Enter Divine →'}
                </p>
              </div>
            </Html>
          </group>

          {/* Curved 180° Eye-Level Luminous Horizon Divider */}
          <mesh position={[0, 1.75, 0]}>
            <cylinderGeometry args={[ARC_RADIUS - 0.25, ARC_RADIUS - 0.25, 0.048, 72, 1, true, HALF_PI, Math.PI]} />
            <meshBasicMaterial
              color={hoveredRealm === 'divine' ? '#D4AF37' : '#5CEEFF'}
              transparent
              opacity={0.82}
              side={THREE.BackSide}
            />
          </mesh>

          {/* LOWER CONCAVE 180° SEMI-CIRCLE BAND: MODE TWILIGHT */}
          <group
            ref={twilightGroupRef}
            position={[0, -2.6, 0]}
            onPointerOver={(e) => {
              e.stopPropagation()
              handleRealmHover('twilight')
              document.body.style.cursor = 'grab'
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto'
            }}
            onClick={(e) => {
              e.stopPropagation()
              handleRealmSingleClick('twilight')
            }}
            onDoubleClick={(e) => {
              e.stopPropagation()
              handleRealmDoubleClick('twilight')
            }}
          >
            {/* Full 180° Concave Moonlit Obsidian Backdrop */}
            <mesh>
              <cylinderGeometry args={[ARC_RADIUS, ARC_RADIUS, 5.8, 72, 1, true, HALF_PI, Math.PI]} />
              <meshBasicMaterial
                color="#14182B"
                transparent
                opacity={hoveredRealm === 'twilight' ? 0.56 : 0.34}
                side={THREE.BackSide}
                depthWrite={false}
              />
            </mesh>

            {/* Subtle Curved Cyan/Magenta Top & Bottom Hairline Borders */}
            <mesh position={[0, 2.9, 0]}>
              <cylinderGeometry args={[ARC_RADIUS - 0.12, ARC_RADIUS - 0.12, 0.048, 72, 1, true, HALF_PI, Math.PI]} />
              <meshBasicMaterial
                color="#5CEEFF"
                transparent
                opacity={hoveredRealm === 'twilight' ? 0.85 : 0.38}
                side={THREE.BackSide}
              />
            </mesh>
            <mesh position={[0, -2.9, 0]}>
              <cylinderGeometry args={[ARC_RADIUS - 0.12, ARC_RADIUS - 0.12, 0.048, 72, 1, true, HALF_PI, Math.PI]} />
              <meshBasicMaterial
                color="#FF4D9A"
                transparent
                opacity={hoveredRealm === 'twilight' ? 0.72 : 0.32}
                side={THREE.BackSide}
              />
            </mesh>

            {/* Center Character Depth Plane on the Concave Arc (Pop-Out Scale Slightly Exceeding Frame) */}
            <CharacterDepthPlane
              assetPath={twilightIdle.path}
              realm="twilight"
              title={twilightIdle.title}
              subtitle={twilightIdle.subtitle}
              width={12.8}
              height={7.2}
              position={[0, 0.55, -CONTENT_RADIUS + 0.4]}
              parallaxStrength={0.12}
              breathingAmplitude={0.04}
            />

            {/* Left Curved Wing Content */}
            <Html
              transform
              distanceFactor={11.2}
              position={[-wingX, 0, wingZ]}
              rotation={[0, WING_ANGLE, 0]}
              style={{ pointerEvents: 'auto' }}
            >
              <div
                id="dashboard-twilight-panel"
                role="button"
                tabIndex={0}
                onMouseEnter={() => handleRealmHover('twilight')}
                onClick={() => handleRealmSingleClick('twilight')}
                onDoubleClick={() => handleRealmDoubleClick('twilight')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') startRealmTransition('twilight')
                }}
                className="w-[360px] text-left select-none space-y-2.5 cursor-grab active:cursor-grabbing"
              >
                <div className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.26em] uppercase text-[#5CEEFF]">
                  <Moon className="h-4 w-4 text-[#FF4D9A]" />
                  <span>MODE TWILIGHT</span>
                </div>
                <h2 className="font-display text-3xl font-bold tracking-[0.14em] uppercase text-[#F8FAFF]">
                  Obsidian Eclipse
                </h2>
                <p className="text-xs leading-relaxed text-[#CFD7EC]">
                  {lang === 'id'
                    ? 'Arahkan ke bawah — Langit malam berbintang cerah, obsidian & sisi corrupted berani.'
                    : 'Aim downward — Luminous starry night, obsidian ruins & bold corrupted charisma.'}
                </p>
              </div>
            </Html>

            {/* Right Curved Wing Content */}
            <Html
              transform
              distanceFactor={11.2}
              position={[wingX, 0, wingZ]}
              rotation={[0, -WING_ANGLE, 0]}
              style={{ pointerEvents: 'auto' }}
            >
              <div
                role="button"
                tabIndex={0}
                onMouseEnter={() => handleRealmHover('twilight')}
                onClick={() => handleRealmSingleClick('twilight')}
                onDoubleClick={() => handleRealmDoubleClick('twilight')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') startRealmTransition('twilight')
                }}
                className="w-[340px] text-right select-none space-y-2.5 cursor-grab active:cursor-grabbing"
              >
                <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[#FF4D9A]">
                  CORRUPTED RUINS · ECLIPSE
                </p>
                <p className="text-xs text-[#CFD7EC]">
                  {lang === 'id'
                    ? 'Gaun gelap terkoyak, rantai emas antik & kabut asap ungu.'
                    : 'Tattered obsidian gown, antique gold chains & violet mist.'}
                </p>
                <p className="font-display text-sm font-bold tracking-[0.22em] uppercase text-[#5CEEFF] pt-1">
                  {lang === 'id' ? 'Klik 2x Masuk Twilight →' : 'Double-Click to Enter Twilight →'}
                </p>
              </div>
            </Html>
          </group>
        </>
      )}

      {/* Ascending World Construction Rig during TRANSITION_3S */}
      {phase === 'TRANSITION_3S' && (
        <group ref={constructRef} position={[0, -8, -14]}>
          {[-7, -3.5, 3.5, 7].map((x, idx) => (
            <mesh key={`c-${idx}`} position={[x, 0, -idx * 1.4]}>
              <cylinderGeometry args={[0.35, 0.45, 9, 10]} />
              <meshStandardMaterial
                color={activeRealm === 'divine' ? '#F4CF72' : '#22283C'}
                emissive={activeRealm === 'divine' ? '#D4AF37' : idx % 2 === 0 ? '#5CEEFF' : '#FF4D9A'}
                emissiveIntensity={0.35}
                metalness={0.7}
                roughness={0.25}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  )
}
