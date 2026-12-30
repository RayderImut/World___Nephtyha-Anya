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

/**
 * Phase 2: 3D Floating Split-Selection Dashboard (NOT glued to screen!)
 * - Floats directly in front of the user in 3D space (`z = -7.8`):
 *   * Upper 3D Floating Panel: Mode DIVINE (Golden Dawn & Sacred Temple)
 *   * Lower 3D Floating Panel: Mode TWILIGHT (Obsidian Eclipse & Starry Ruins)
 * - Aiming cursor UP / hovering Divine transitions the 3D world to bright luminous white-gold
 *   and reveals the 3D Divine temple architecture.
 * - Aiming cursor DOWN / hovering Twilight transitions the 3D world to dark moonlit obsidian
 *   and reveals the 3D Twilight ruins.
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

  const godRaysMat = useMemo(() => createGodRaysMaterial('#FCE7B2', 0.28), [])
  useEffect(() => () => godRaysMat.dispose(), [godRaysMat])

  // Track cursor vertical aim (Up -> Divine bright white, Down -> Twilight dark)
  useEffect(() => {
    if (phase !== 'DASHBOARD_PORTAL') return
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
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [phase, setHoveredDashboardRealm])

  useEffect(() => {
    if (phase === 'DASHBOARD_PORTAL') {
      camYRef.current = { y: 1.7, z: 0 }
      camera.position.set(0, 1.7, 0)
      camera.rotation.set(0, 0, 0)
      return
    }

    if (phase === 'TRANSITION_3S') {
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

    // Smooth camera parallax + subtle vertical aim toward Divine (up) or Twilight (down)
    const px = state.pointer.x * (isTransitioning ? 0.18 : 0.65)
    const aimY = isTransitioning
      ? 1.5 * Math.sin(tProg * Math.PI)
      : state.pointer.y * 0.72
    camera.position.x = THREE.MathUtils.damp(camera.position.x, px, 5, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, camYRef.current.y + aimY * 0.35, 6, dt)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, camYRef.current.z, 6, dt)
    camera.lookAt(px * 0.35, camYRef.current.y + aimY * 0.9, -14)

    // Smooth scale & Z-pop on the 3D floating Divine & Twilight panels
    if (divineGroupRef.current) {
      const targetScale = previewTarget === 'divine' ? 1.08 : previewTarget === 'twilight' ? 0.92 : 1.0
      const targetZ = previewTarget === 'divine' ? -7.2 : -7.9
      divineGroupRef.current.scale.setScalar(
        THREE.MathUtils.damp(divineGroupRef.current.scale.x, targetScale, 6, dt)
      )
      divineGroupRef.current.position.z = THREE.MathUtils.damp(divineGroupRef.current.position.z, targetZ, 6, dt)
    }

    if (twilightGroupRef.current) {
      const targetScale = previewTarget === 'twilight' ? 1.08 : previewTarget === 'divine' ? 0.92 : 1.0
      const targetZ = previewTarget === 'twilight' ? -7.2 : -7.9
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
  const pillarXs = [-10, -6.2, 6.2, 10]

  return (
    <group>
      {/* Live 3D World Preview: Divine Golden Temple */}
      <group ref={divinePreviewRef} scale={0.001}>
        <mesh position={[0, 5.2, -20]} material={godRaysMat}>
          <planeGeometry args={[32, 20]} />
        </mesh>
        {pillarXs.map((x, idx) => (
          <group key={`d-${idx}`} position={[x, 1.5, -15 - (idx % 2) * 4]}>
            <mesh>
              <cylinderGeometry args={[0.42, 0.54, 12, 14]} />
              <meshStandardMaterial color="#FFF6EC" metalness={0.25} roughness={0.35} />
            </mesh>
            <mesh position={[0, 6.1, 0]}>
              <cylinderGeometry args={[0.72, 0.45, 0.6, 14]} />
              <meshStandardMaterial color="#D4AF37" metalness={0.85} roughness={0.2} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 6.8, -18]}>
          <torusGeometry args={[4.8, 0.14, 16, 64, Math.PI]} />
          <meshStandardMaterial color="#F6D365" emissive="#D4AF37" emissiveIntensity={0.55} metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* Live 3D World Preview: Twilight Obsidian Ruins */}
      <group ref={twilightPreviewRef} scale={0.001}>
        {pillarXs.map((x, idx) => (
          <group key={`t-${idx}`} position={[x, 1.8, -15 - (idx % 2) * 4]} rotation={[0, 0, idx % 2 === 0 ? 0.08 : -0.09]}>
            <mesh>
              <boxGeometry args={[0.85, 12, 0.85]} />
              <meshStandardMaterial color="#181C2E" metalness={0.78} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0, 0.44]}>
              <planeGeometry args={[0.12, 10.2]} />
              <meshBasicMaterial color={idx % 2 === 0 ? '#5CEEFF' : '#FF4D9A'} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 5.2, -19]}>
          <torusGeometry args={[4.8, 0.09, 16, 72]} />
          <meshBasicMaterial color="#5CEEFF" />
        </mesh>
      </group>

      {/* =====================================================================
          3D FLOATING SPLIT-SELECTION INTERFACE IN FRONT OF USER (NOT SCREEN-GLUED)
         ===================================================================== */}
      {phase === 'DASHBOARD_PORTAL' && (
        <>
          {/* UPPER 3D FLOATING SELECTION: MODE DIVINE */}
          <group
            ref={divineGroupRef}
            position={[0, 3.05, -7.8]}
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
            {/* Subtle glowing 3D backing glass halo (zero thick box) */}
            <mesh position={[0, 0, -0.35]}>
              <planeGeometry args={[10.4, 2.35]} />
              <meshBasicMaterial
                color="#FFF8E8"
                transparent
                opacity={hoveredRealm === 'divine' ? 0.46 : 0.24}
                depthWrite={false}
              />
            </mesh>

            <CharacterDepthPlane
              assetPath={divineIdle.path}
              realm="divine"
              title={divineIdle.title}
              subtitle={divineIdle.subtitle}
              width={3.9}
              height={2.2}
              position={[0, 0, 0]}
              parallaxStrength={0.12}
              breathingAmplitude={0.03}
              onClick={() => startRealmTransition('divine')}
            />

            <Html
              transform
              distanceFactor={4.2}
              position={[-3.35, 0, 0.1]}
              style={{ pointerEvents: 'auto' }}
            >
              <button
                id="dashboard-divine-panel"
                type="button"
                onMouseEnter={() => setHoveredDashboardRealm('divine')}
                onClick={() => startRealmTransition('divine')}
                className="w-[260px] text-left select-none space-y-1.5 cursor-pointer bg-transparent border-0"
              >
                <div className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.26em] uppercase text-[#B5830E]">
                  <Sun className="h-3.5 w-3.5" />
                  <span>MODE DIVINE</span>
                </div>
                <h2 className="font-display text-2xl font-bold tracking-[0.14em] uppercase text-[#2A1C13]">
                  Golden Dawn
                </h2>
                <p className="text-[11px] leading-relaxed text-[#4E3624]">
                  {lang === 'id'
                    ? 'Arahkan ke atas — Kuil fajar emas, cahaya mentari pagi & pesona ceria sang Dewi.'
                    : 'Aim upward — Golden dawn temple, morning sunlight & radiant goddess warmth.'}
                </p>
              </button>
            </Html>

            <Html
              transform
              distanceFactor={4.2}
              position={[3.35, 0, 0.1]}
              style={{ pointerEvents: 'auto' }}
            >
              <button
                type="button"
                onMouseEnter={() => setHoveredDashboardRealm('divine')}
                onClick={() => startRealmTransition('divine')}
                className="w-[240px] text-right select-none space-y-1.5 cursor-pointer bg-transparent border-0"
              >
                <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#9A6B12]">
                  SACRED TEMPLE · SUNLIGHT
                </p>
                <p className="text-[11px] text-[#4E3624]">
                  {lang === 'id'
                    ? 'Gaun putih mutiara, rok sheer emas & ornamen surya.'
                    : 'Pearl-white silk, sheer golden drape & solar ornaments.'}
                </p>
                <p className="font-display text-xs font-bold tracking-[0.22em] uppercase text-[#B5830E]">
                  {lang === 'id' ? 'Klik Masuk Divine →' : 'Click to Enter Divine →'}
                </p>
              </button>
            </Html>
          </group>

          {/* 3D Luminous Horizon Hairline Divider */}
          <mesh position={[0, 1.72, -7.6]}>
            <planeGeometry args={[10.8, 0.025]} />
            <meshBasicMaterial
              color={hoveredRealm === 'divine' ? '#D4AF37' : '#5CEEFF'}
              transparent
              opacity={0.75}
            />
          </mesh>

          {/* LOWER 3D FLOATING SELECTION: MODE TWILIGHT */}
          <group
            ref={twilightGroupRef}
            position={[0, 0.35, -7.8]}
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
            <mesh position={[0, 0, -0.35]}>
              <planeGeometry args={[10.4, 2.35]} />
              <meshBasicMaterial
                color="#14182B"
                transparent
                opacity={hoveredRealm === 'twilight' ? 0.56 : 0.34}
                depthWrite={false}
              />
            </mesh>

            <CharacterDepthPlane
              assetPath={twilightIdle.path}
              realm="twilight"
              title={twilightIdle.title}
              subtitle={twilightIdle.subtitle}
              width={3.9}
              height={2.2}
              position={[0, 0, 0]}
              parallaxStrength={0.12}
              breathingAmplitude={0.03}
              onClick={() => startRealmTransition('twilight')}
            />

            <Html
              transform
              distanceFactor={4.2}
              position={[-3.35, 0, 0.1]}
              style={{ pointerEvents: 'auto' }}
            >
              <button
                id="dashboard-twilight-panel"
                type="button"
                onMouseEnter={() => setHoveredDashboardRealm('twilight')}
                onClick={() => startRealmTransition('twilight')}
                className="w-[260px] text-left select-none space-y-1.5 cursor-pointer bg-transparent border-0"
              >
                <div className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.26em] uppercase text-[#5CEEFF]">
                  <Moon className="h-3.5 w-3.5 text-[#FF4D9A]" />
                  <span>MODE TWILIGHT</span>
                </div>
                <h2 className="font-display text-2xl font-bold tracking-[0.14em] uppercase text-[#F8FAFF]">
                  Obsidian Eclipse
                </h2>
                <p className="text-[11px] leading-relaxed text-[#CFD7EC]">
                  {lang === 'id'
                    ? 'Arahkan ke bawah — Langit malam berbintang cerah, obsidian & sisi corrupted berani.'
                    : 'Aim downward — Luminous starry night, obsidian ruins & bold corrupted charisma.'}
                </p>
              </button>
            </Html>

            <Html
              transform
              distanceFactor={4.2}
              position={[3.35, 0, 0.1]}
              style={{ pointerEvents: 'auto' }}
            >
              <button
                type="button"
                onMouseEnter={() => setHoveredDashboardRealm('twilight')}
                onClick={() => startRealmTransition('twilight')}
                className="w-[240px] text-right select-none space-y-1.5 cursor-pointer bg-transparent border-0"
              >
                <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#FF4D9A]">
                  CORRUPTED RUINS · ECLIPSE
                </p>
                <p className="text-[11px] text-[#CFD7EC]">
                  {lang === 'id'
                    ? 'Gaun gelap terkoyak, rantai emas antik & kabut asap ungu.'
                    : 'Tattered obsidian gown, antique gold chains & violet mist.'}
                </p>
                <p className="font-display text-xs font-bold tracking-[0.22em] uppercase text-[#5CEEFF]">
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
