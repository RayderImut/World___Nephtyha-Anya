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
 * High-altitude diagonal 3D falling meteor shower visible in the distant upper sky
 * when hovering/aiming at Mode Twilight on the Dashboard.
 */
function TwilightMeteorShower() {
  const meteorRefs = useRef<Array<THREE.Group | null>>([])

  const meteors = useMemo<MeteorSeed[]>(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        startX: -36 + ((i * 19) % 72),
        startY: 22 + (i % 5) * 4.5,
        z: -36 - (i % 4) * 10,
        speed: 0.42 + (i % 5) * 0.14,
        phase: (i * 0.37) % 1,
        length: 4.5 + (i % 4) * 1.9,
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
      const cycle = (t * m.speed + m.phase) % 1.4
      if (cycle > 1.0) {
        grp.visible = false
        continue
      }
      grp.visible = true
      const travel = cycle * 38
      // Diagonal streak from upper-right to lower-left across the high distant sky
      grp.position.set(m.startX - travel * 0.85, m.startY - travel * 0.52, m.z)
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
          {/* Glowing meteor head */}
          <mesh position={[0, -m.length * 0.5, 0]}>
            <sphereGeometry args={[0.16, 10, 10]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          {/* Luminous tapered meteor tail */}
          <mesh>
            <cylinderGeometry args={[0.012, 0.11, m.length, 8]} />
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
 * Phase 2: Wide & Spacious 3D Floating Split-Selection Dashboard (NOT glued to screen!)
 * - Positioned comfortably forward (`z = -11.4`) with wide (`19.5`) & tall (`4.25`) upper/lower panels
 *   for a fuller, grander forward viewport presence.
 * - Full ±90° left/right panning (`-PI/2 .. +PI/2`) via click-and-drag / touch-drag (respects lookSensitivity).
 * - Aiming cursor UP / hovering Divine transitions the 3D world to bright luminous white-gold.
 * - Aiming cursor DOWN / hovering Twilight transitions the 3D world to dark moonlit obsidian.
 * - Clicking either 3D panel launches the 3.0s simultaneous transition (+Y upward climb to Pos 00).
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

  // ±90° Left/Right panning state
  const yawRef = useRef(0)
  const targetYawRef = useRef(0)
  const pitchRef = useRef(0)
  const isDraggingRef = useRef(false)
  const lastPointerXRef = useRef(0)
  const touchStartXRef = useRef(0)
  const eulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'))

  const godRaysMat = useMemo(() => createGodRaysMaterial('#FCE7B2', 0.28), [])
  useEffect(() => () => godRaysMat.dispose(), [godRaysMat])

  // Track vertical aim (Up -> Divine bright white, Down -> Twilight dark) + ±90° horizontal drag pan
  useEffect(() => {
    if (phase !== 'DASHBOARD_PORTAL') return

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest('button, a, input')) return
      isDraggingRef.current = true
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
      const sens = useAppStore.getState().lookSensitivity
      const dx = e.clientX - lastPointerXRef.current
      lastPointerXRef.current = e.clientX
      targetYawRef.current = THREE.MathUtils.clamp(
        targetYawRef.current + dx * 0.0052 * sens,
        -HALF_PI,
        HALF_PI
      )
    }

    const onPointerUp = () => {
      isDraggingRef.current = false
    }

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 0) return
      touchStartXRef.current = e.touches[0].clientX
    }

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0) return
      const sens = useAppStore.getState().lookSensitivity
      const dx = e.touches[0].clientX - touchStartXRef.current
      touchStartXRef.current = e.touches[0].clientX
      targetYawRef.current = THREE.MathUtils.clamp(
        targetYawRef.current + dx * 0.0052 * sens,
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
      camYRef.current = { y: 1.7, z: 0 }
      yawRef.current = 0
      targetYawRef.current = 0
      pitchRef.current = 0
      camera.position.set(0, 1.7, 0)
      camera.rotation.set(0, 0, 0)
      return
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

    // Smooth ±90° horizontal yaw + gentle vertical pitch toward Divine (up) or Twilight (down)
    yawRef.current = THREE.MathUtils.damp(
      yawRef.current,
      isTransitioning ? 0 : targetYawRef.current,
      6.2,
      dt
    )
    const targetPitch = isTransitioning
      ? 0.14 * Math.sin(tProg * Math.PI)
      : state.pointer.y * 0.12
    pitchRef.current = THREE.MathUtils.damp(pitchRef.current, targetPitch, 5.5, dt)

    camera.position.x = THREE.MathUtils.damp(camera.position.x, 0, 5, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, camYRef.current.y, 6, dt)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, camYRef.current.z, 6, dt)

    eulerRef.current.set(pitchRef.current, yawRef.current, 0, 'YXZ')
    camera.quaternion.setFromEuler(eulerRef.current)

    // Smooth scale & Z-pop on the wide forward 3D floating Divine & Twilight panels
    if (divineGroupRef.current) {
      const targetScale = previewTarget === 'divine' ? 1.05 : previewTarget === 'twilight' ? 0.94 : 1.0
      const targetZ = previewTarget === 'divine' ? -10.7 : -11.4
      divineGroupRef.current.scale.setScalar(
        THREE.MathUtils.damp(divineGroupRef.current.scale.x, targetScale, 6, dt)
      )
      divineGroupRef.current.position.z = THREE.MathUtils.damp(divineGroupRef.current.position.z, targetZ, 6, dt)
    }

    if (twilightGroupRef.current) {
      const targetScale = previewTarget === 'twilight' ? 1.05 : previewTarget === 'divine' ? 0.94 : 1.0
      const targetZ = previewTarget === 'twilight' ? -10.7 : -11.4
      twilightGroupRef.current.scale.setScalar(
        THREE.MathUtils.damp(twilightGroupRef.current.scale.x, targetScale, 6, dt)
      )
      twilightGroupRef.current.position.z = THREE.MathUtils.damp(twilightGroupRef.current.position.z, targetZ, 6, dt)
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
  const pillarXs = [-16, -11.5, 11.5, 16]

  return (
    <group>
      {/* Live 3D World Preview: Divine Golden Temple */}
      <group ref={divinePreviewRef} scale={0.001}>
        <mesh position={[0, 6.2, -26]} material={godRaysMat}>
          <planeGeometry args={[42, 24]} />
        </mesh>
        {pillarXs.map((x, idx) => (
          <group key={`d-${idx}`} position={[x, 1.5, -19 - (idx % 2) * 5]}>
            <mesh>
              <cylinderGeometry args={[0.48, 0.62, 15, 16]} />
              <meshStandardMaterial color="#FFF6EC" metalness={0.25} roughness={0.35} />
            </mesh>
            <mesh position={[0, 7.6, 0]}>
              <cylinderGeometry args={[0.82, 0.5, 0.7, 16]} />
              <meshStandardMaterial color="#D4AF37" metalness={0.85} roughness={0.2} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 8.2, -24]}>
          <torusGeometry args={[6.4, 0.16, 16, 64, Math.PI]} />
          <meshStandardMaterial color="#F6D365" emissive="#D4AF37" emissiveIntensity={0.55} metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* Live 3D World Preview: Twilight Obsidian Ruins + High-Sky Falling Meteors */}
      <group ref={twilightPreviewRef} scale={0.001}>
        <TwilightMeteorShower />
        {pillarXs.map((x, idx) => (
          <group key={`t-${idx}`} position={[x, 1.8, -19 - (idx % 2) * 5]} rotation={[0, 0, idx % 2 === 0 ? 0.08 : -0.09]}>
            <mesh>
              <boxGeometry args={[1.0, 15, 1.0]} />
              <meshStandardMaterial color="#181C2E" metalness={0.78} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0, 0.52]}>
              <planeGeometry args={[0.14, 13.0]} />
              <meshBasicMaterial color={idx % 2 === 0 ? '#5CEEFF' : '#FF4D9A'} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 6.2, -25]}>
          <torusGeometry args={[6.4, 0.11, 16, 72]} />
          <meshBasicMaterial color="#5CEEFF" />
        </mesh>
      </group>

      {/* =====================================================================
          WIDE & TALL 3D FLOATING SPLIT-SELECTION INTERFACE FURTHER FORWARD
         ===================================================================== */}
      {phase === 'DASHBOARD_PORTAL' && (
        <>
          {/* UPPER 3D FLOATING SELECTION: MODE DIVINE */}
          <group
            ref={divineGroupRef}
            position={[0, 4.15, -11.4]}
            onPointerOver={(e) => {
              e.stopPropagation()
              setHoveredDashboardRealm('divine')
              document.body.style.cursor = 'pointer'
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto'
            }}
            onClick={(e) => {
              e.stopPropagation()
              startRealmTransition('divine')
            }}
          >
            {/* Expansive Soft Luminous Backdrop Plane */}
            <mesh position={[0, 0, -0.45]}>
              <planeGeometry args={[19.5, 4.25]} />
              <meshBasicMaterial
                color="#FFF8E8"
                transparent
                opacity={hoveredRealm === 'divine' ? 0.48 : 0.26}
                depthWrite={false}
              />
            </mesh>

            <CharacterDepthPlane
              assetPath={divineIdle.path}
              realm="divine"
              title={divineIdle.title}
              subtitle={divineIdle.subtitle}
              width={6.4}
              height={3.6}
              position={[0, 0, 0]}
              parallaxStrength={0.14}
              breathingAmplitude={0.04}
              onClick={() => startRealmTransition('divine')}
            />

            <Html
              transform
              distanceFactor={6.2}
              position={[-6.2, 0, 0.15]}
              style={{ pointerEvents: 'auto' }}
            >
              <button
                id="dashboard-divine-panel"
                type="button"
                onMouseEnter={() => setHoveredDashboardRealm('divine')}
                onClick={() => startRealmTransition('divine')}
                className="w-[330px] text-left select-none space-y-2 cursor-pointer bg-transparent border-0"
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
              </button>
            </Html>

            <Html
              transform
              distanceFactor={6.2}
              position={[6.2, 0, 0.15]}
              style={{ pointerEvents: 'auto' }}
            >
              <button
                type="button"
                onMouseEnter={() => setHoveredDashboardRealm('divine')}
                onClick={() => startRealmTransition('divine')}
                className="w-[310px] text-right select-none space-y-2 cursor-pointer bg-transparent border-0"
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
                  {lang === 'id' ? 'Klik Masuk Divine →' : 'Click to Enter Divine →'}
                </p>
              </button>
            </Html>
          </group>

          {/* Wide 3D Luminous Horizon Hairline Divider */}
          <mesh position={[0, 1.72, -11.2]}>
            <planeGeometry args={[20.2, 0.032]} />
            <meshBasicMaterial
              color={hoveredRealm === 'divine' ? '#D4AF37' : '#5CEEFF'}
              transparent
              opacity={0.78}
            />
          </mesh>

          {/* LOWER 3D FLOATING SELECTION: MODE TWILIGHT */}
          <group
            ref={twilightGroupRef}
            position={[0, -0.7, -11.4]}
            onPointerOver={(e) => {
              e.stopPropagation()
              setHoveredDashboardRealm('twilight')
              document.body.style.cursor = 'pointer'
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto'
            }}
            onClick={(e) => {
              e.stopPropagation()
              startRealmTransition('twilight')
            }}
          >
            <mesh position={[0, 0, -0.45]}>
              <planeGeometry args={[19.5, 4.25]} />
              <meshBasicMaterial
                color="#14182B"
                transparent
                opacity={hoveredRealm === 'twilight' ? 0.58 : 0.36}
                depthWrite={false}
              />
            </mesh>

            <CharacterDepthPlane
              assetPath={twilightIdle.path}
              realm="twilight"
              title={twilightIdle.title}
              subtitle={twilightIdle.subtitle}
              width={6.4}
              height={3.6}
              position={[0, 0, 0]}
              parallaxStrength={0.14}
              breathingAmplitude={0.04}
              onClick={() => startRealmTransition('twilight')}
            />

            <Html
              transform
              distanceFactor={6.2}
              position={[-6.2, 0, 0.15]}
              style={{ pointerEvents: 'auto' }}
            >
              <button
                id="dashboard-twilight-panel"
                type="button"
                onMouseEnter={() => setHoveredDashboardRealm('twilight')}
                onClick={() => startRealmTransition('twilight')}
                className="w-[330px] text-left select-none space-y-2 cursor-pointer bg-transparent border-0"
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
              </button>
            </Html>

            <Html
              transform
              distanceFactor={6.2}
              position={[6.2, 0, 0.15]}
              style={{ pointerEvents: 'auto' }}
            >
              <button
                type="button"
                onMouseEnter={() => setHoveredDashboardRealm('twilight')}
                onClick={() => startRealmTransition('twilight')}
                className="w-[310px] text-right select-none space-y-2 cursor-pointer bg-transparent border-0"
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
                  {lang === 'id' ? 'Klik Masuk Twilight →' : 'Click to Enter Twilight →'}
                </p>
              </button>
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
