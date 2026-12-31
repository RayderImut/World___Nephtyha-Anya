import { useEffect, useMemo, useRef } from 'react'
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
  z: number
  speed: number
  phase: number
  length: number
  color: string
}

/**
 * Expanded High-Altitude 3D Falling Meteor Shower (34 meteors spanning wide ±90° sky)
 * visible when hovering/aiming at Mode Twilight on the Dashboard.
 */
function TwilightMeteorShower() {
  const meteorRefs = useRef<Array<THREE.Group | null>>([])

  const meteors = useMemo<MeteorSeed[]>(
    () =>
      Array.from({ length: 34 }, (_, i) => ({
        startX: -72 + ((i * 29) % 144),
        startY: 20 + (i % 6) * 4.4,
        z: -28 - (i % 6) * 9.5,
        speed: 0.36 + (i % 6) * 0.12,
        phase: (i * 0.29) % 1,
        length: 4.8 + (i % 5) * 1.8,
        color: i % 3 === 0 ? '#FF5CA8' : i % 2 === 0 ? '#6CF2FF' : '#F4F8FF',
      })),
    []
  )

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    for (let i = 0; i < meteors.length; i++) {
      const grp = meteorRefs.current[i]
      if (!grp) continue
      const m = meteors[i]
      const cycle = (t * m.speed + m.phase) % 1.32
      if (cycle > 1.0) {
        grp.visible = false
        continue
      }
      grp.visible = true
      const travel = cycle * 44
      grp.position.set(m.startX - travel * 0.85, m.startY - travel * 0.54, m.z)
      const fadeScale = Math.sin(cycle * Math.PI)
      grp.scale.set(1, Math.max(0.15, fadeScale), 1)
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
          rotation={[0, 0, -Math.PI * 0.32]}
        >
          <mesh position={[0, -m.length * 0.5, 0]}>
            <sphereGeometry args={[0.16, 8, 8]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.014, 0.11, m.length, 6]} />
            <meshBasicMaterial
              color={m.color}
              transparent
              opacity={0.86}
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

const ARC_RADIUS = 17.5
const CONTENT_RADIUS = 16.9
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

  // Calibrated ±90° Left/Right panning state
  const yawRef = useRef(0)
  const targetYawRef = useRef(0)
  const pitchRef = useRef(0)
  const isDraggingRef = useRef(false)
  const didDragRef = useRef(false)
  const dragStartXRef = useRef(0)
  const dragStartYRef = useRef(0)
  const lastPointerXRef = useRef(0)
  const touchStartXRef = useRef(0)
  const eulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'))

  const godRaysMat = useMemo(() => createGodRaysMaterial('#FCE7B2', 0.28), [])
  useEffect(() => () => godRaysMat.dispose(), [godRaysMat])

  const handleRealmDoubleClick = (realm: 'divine' | 'twilight') => {
    if (didDragRef.current) return
    startRealmTransition(realm)
  }

  // Track vertical aim (Up -> Divine, Down -> Twilight) + calibrated non-slippery ±90° horizontal drag pan
  useEffect(() => {
    if (phase !== 'DASHBOARD_PORTAL') return

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest('button, a, input')) return
      isDraggingRef.current = true
      didDragRef.current = false
      dragStartXRef.current = e.clientX
      dragStartYRef.current = e.clientY
      lastPointerXRef.current = e.clientX
    }

    const onPointerMove = (e: PointerEvent) => {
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

      if (!isDraggingRef.current) return
      if (
        !didDragRef.current &&
        Math.hypot(e.clientX - dragStartXRef.current, e.clientY - dragStartYRef.current) > 6
      ) {
        didDragRef.current = true
      }

      // Calibrated steady sensitivity (not slippery)
      const rawSens = useAppStore.getState().lookSensitivity
      const calibratedSens = THREE.MathUtils.clamp(rawSens, 0.5, 1.35)
      const dx = e.clientX - lastPointerXRef.current
      lastPointerXRef.current = e.clientX
      targetYawRef.current = THREE.MathUtils.clamp(
        targetYawRef.current + dx * 0.0024 * calibratedSens,
        -HALF_PI,
        HALF_PI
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
      touchStartXRef.current = tx
      targetYawRef.current = THREE.MathUtils.clamp(
        targetYawRef.current + dx * 0.0024 * calibratedSens,
        -HALF_PI,
        HALF_PI
      )
    }

    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    window.addEventListener('mouseleave', onPointerUp)
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })

    return () => {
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
        targetYawRef.current = 0
        window.setTimeout(() => {
          window.dispatchEvent(
            new CustomEvent('nephthya:portal-veil', { detail: { direction: 'to-cover' } })
          )
        }, 320)
        gsap.to(camYRef.current, {
          y: 2.4,
          z: 5.8,
          duration: 0.85,
          ease: 'power3.inOut',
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

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const elapsed = state.clock.getElapsedTime()
    godRaysMat.uniforms.uTime.value = elapsed

    const isTransitioning = phase === 'TRANSITION_3S'
    const tProg = useAppStore.getState().transitionProgress
    const previewTarget = isTransitioning ? activeRealm : hoveredRealm

    // Crisp, controlled damping so horizontal panning stops cleanly without sliding
    yawRef.current = THREE.MathUtils.damp(
      yawRef.current,
      isTransitioning ? 0 : targetYawRef.current,
      9.0,
      dt
    )
    const targetPitch = isTransitioning
      ? 0.14 * Math.sin(tProg * Math.PI)
      : state.pointer.y * 0.06
    pitchRef.current = THREE.MathUtils.damp(pitchRef.current, targetPitch, 7.0, dt)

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

  const divineIdle = REALM_ASSETS.divine.dashboard_idle
  const twilightIdle = REALM_ASSETS.twilight.dashboard_idle
  const pillarXs = [-20, -14, 14, 20]

  const wingX = Math.sin(WING_ANGLE) * CONTENT_RADIUS
  const wingZ = -Math.cos(WING_ANGLE) * CONTENT_RADIUS

  return (
    <group>
      {/* Live 3D World Preview: Divine Golden Temple + Falling Starlight Rain */}
      <group ref={divinePreviewRef} scale={0.001}>
        <DivineStarlightRain />
        <mesh position={[0, 6.8, -32]} material={godRaysMat}>
          <planeGeometry args={[52, 28]} />
        </mesh>
        {pillarXs.map((x, idx) => (
          <group key={`d-${idx}`} position={[x, 1.8, -25 - (idx % 2) * 6]}>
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
        <mesh position={[0, 9.2, -30]}>
          <torusGeometry args={[7.4, 0.18, 16, 64, Math.PI]} />
          <meshStandardMaterial color="#F6D365" emissive="#D4AF37" emissiveIntensity={0.55} metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* Live 3D World Preview: Twilight Obsidian Ruins + High-Sky Falling Meteors */}
      <group ref={twilightPreviewRef} scale={0.001}>
        <TwilightMeteorShower />
        {pillarXs.map((x, idx) => (
          <group key={`t-${idx}`} position={[x, 2.0, -25 - (idx % 2) * 6]} rotation={[0, 0, idx % 2 === 0 ? 0.08 : -0.09]}>
            <mesh>
              <boxGeometry args={[1.1, 17, 1.1]} />
              <meshStandardMaterial color="#181C2E" metalness={0.78} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0, 0.56]}>
              <planeGeometry args={[0.15, 14.5]} />
              <meshBasicMaterial color={idx % 2 === 0 ? '#5CEEFF' : '#FF4D9A'} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 7.0, -31]}>
          <torusGeometry args={[7.4, 0.12, 16, 72]} />
          <meshBasicMaterial color="#5CEEFF" />
        </mesh>
      </group>

      {/* =====================================================================
          SPACIOUS CONCAVE 180° SEMI-CIRCLE 3D SPLIT-SELECTION BOARDS (R=17.5)
          Double-click ONLY to enter — single click or drag never triggers entry
         ===================================================================== */}
      {phase === 'DASHBOARD_PORTAL' && (
        <>
          {/* UPPER CONCAVE 180° SEMI-CIRCLE BAND: MODE DIVINE */}
          <group
            ref={divineGroupRef}
            position={[0, 4.95, 0]}
            onPointerOver={(e) => {
              e.stopPropagation()
              setHoveredDashboardRealm('divine')
              document.body.style.cursor = 'grab'
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto'
            }}
            onDoubleClick={(e) => {
              e.stopPropagation()
              handleRealmDoubleClick('divine')
            }}
          >
            {/* Full 180° Concave Luminous Backdrop (-90° left to +90° right) */}
            <mesh>
              <cylinderGeometry args={[ARC_RADIUS, ARC_RADIUS, 5.4, 72, 1, true, HALF_PI, Math.PI]} />
              <meshBasicMaterial
                color="#FFF8E8"
                transparent
                opacity={hoveredRealm === 'divine' ? 0.44 : 0.24}
                side={THREE.BackSide}
                depthWrite={false}
              />
            </mesh>

            {/* Subtle Curved Golden Top & Bottom Hairline Borders */}
            <mesh position={[0, 2.7, 0]}>
              <cylinderGeometry args={[ARC_RADIUS - 0.12, ARC_RADIUS - 0.12, 0.045, 72, 1, true, HALF_PI, Math.PI]} />
              <meshBasicMaterial
                color="#D4AF37"
                transparent
                opacity={hoveredRealm === 'divine' ? 0.85 : 0.42}
                side={THREE.BackSide}
              />
            </mesh>
            <mesh position={[0, -2.7, 0]}>
              <cylinderGeometry args={[ARC_RADIUS - 0.12, ARC_RADIUS - 0.12, 0.045, 72, 1, true, HALF_PI, Math.PI]} />
              <meshBasicMaterial
                color="#D4AF37"
                transparent
                opacity={hoveredRealm === 'divine' ? 0.72 : 0.35}
                side={THREE.BackSide}
              />
            </mesh>

            {/* Center Character Depth Plane on the Concave Arc */}
            <CharacterDepthPlane
              assetPath={divineIdle.path}
              realm="divine"
              title={divineIdle.title}
              subtitle={divineIdle.subtitle}
              width={8.2}
              height={4.6}
              position={[0, 0, -CONTENT_RADIUS]}
              parallaxStrength={0.12}
              breathingAmplitude={0.04}
            />

            {/* Left Curved Wing Content */}
            <Html
              transform
              distanceFactor={9.2}
              position={[-wingX, 0, wingZ]}
              rotation={[0, WING_ANGLE, 0]}
              style={{ pointerEvents: 'auto' }}
            >
              <div
                id="dashboard-divine-panel"
                role="button"
                tabIndex={0}
                onMouseEnter={() => setHoveredDashboardRealm('divine')}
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
              distanceFactor={9.2}
              position={[wingX, 0, wingZ]}
              rotation={[0, -WING_ANGLE, 0]}
              style={{ pointerEvents: 'auto' }}
            >
              <div
                role="button"
                tabIndex={0}
                onMouseEnter={() => setHoveredDashboardRealm('divine')}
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
            <cylinderGeometry args={[ARC_RADIUS - 0.25, ARC_RADIUS - 0.25, 0.045, 72, 1, true, HALF_PI, Math.PI]} />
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
            position={[0, -1.45, 0]}
            onPointerOver={(e) => {
              e.stopPropagation()
              setHoveredDashboardRealm('twilight')
              document.body.style.cursor = 'grab'
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto'
            }}
            onDoubleClick={(e) => {
              e.stopPropagation()
              handleRealmDoubleClick('twilight')
            }}
          >
            {/* Full 180° Concave Moonlit Obsidian Backdrop */}
            <mesh>
              <cylinderGeometry args={[ARC_RADIUS, ARC_RADIUS, 5.4, 72, 1, true, HALF_PI, Math.PI]} />
              <meshBasicMaterial
                color="#14182B"
                transparent
                opacity={hoveredRealm === 'twilight' ? 0.56 : 0.34}
                side={THREE.BackSide}
                depthWrite={false}
              />
            </mesh>

            {/* Subtle Curved Cyan/Magenta Top & Bottom Hairline Borders */}
            <mesh position={[0, 2.7, 0]}>
              <cylinderGeometry args={[ARC_RADIUS - 0.12, ARC_RADIUS - 0.12, 0.045, 72, 1, true, HALF_PI, Math.PI]} />
              <meshBasicMaterial
                color="#5CEEFF"
                transparent
                opacity={hoveredRealm === 'twilight' ? 0.85 : 0.38}
                side={THREE.BackSide}
              />
            </mesh>
            <mesh position={[0, -2.7, 0]}>
              <cylinderGeometry args={[ARC_RADIUS - 0.12, ARC_RADIUS - 0.12, 0.045, 72, 1, true, HALF_PI, Math.PI]} />
              <meshBasicMaterial
                color="#FF4D9A"
                transparent
                opacity={hoveredRealm === 'twilight' ? 0.72 : 0.32}
                side={THREE.BackSide}
              />
            </mesh>

            {/* Center Character Depth Plane on the Concave Arc */}
            <CharacterDepthPlane
              assetPath={twilightIdle.path}
              realm="twilight"
              title={twilightIdle.title}
              subtitle={twilightIdle.subtitle}
              width={8.2}
              height={4.6}
              position={[0, 0, -CONTENT_RADIUS]}
              parallaxStrength={0.12}
              breathingAmplitude={0.04}
            />

            {/* Left Curved Wing Content */}
            <Html
              transform
              distanceFactor={9.2}
              position={[-wingX, 0, wingZ]}
              rotation={[0, WING_ANGLE, 0]}
              style={{ pointerEvents: 'auto' }}
            >
              <div
                id="dashboard-twilight-panel"
                role="button"
                tabIndex={0}
                onMouseEnter={() => setHoveredDashboardRealm('twilight')}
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
              distanceFactor={9.2}
              position={[wingX, 0, wingZ]}
              rotation={[0, -WING_ANGLE, 0]}
              style={{ pointerEvents: 'auto' }}
            >
              <div
                role="button"
                tabIndex={0}
                onMouseEnter={() => setHoveredDashboardRealm('twilight')}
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
