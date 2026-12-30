import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import * as THREE from 'three'
import { createGodRaysMaterial } from '../../shaders/GodRaysShader'
import { useAppStore } from '../../store/useAppStore'

/**
 * Phase 2 & 3s Transition 3D Backdrop:
 * - Forward-locked camera with subtle mouse parallax (no 360° rotation).
 * - Hovering Divine reveals Golden Dawn temple pillars & God Rays behind the portal.
 * - Hovering Twilight reveals Obsidian Eclipse ruins & cyan/rose monoliths.
 * - On click (`TRANSITION_3S`), runs a 3.0s simultaneous sequence:
 *   1. Sky surges into chosen realm palette
 *   2. Camera launches far UP (+Y) for BOTH Divine & Twilight
 *   3. Pillars & arches emerge from below, above, and sides before landing at Pos 00.
 */
export function DashboardPortal3D() {
  const { camera } = useThree()
  const phase = useAppStore((s) => s.phase)
  const hoveredRealm = useAppStore((s) => s.hoveredDashboardRealm)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const setTransitionProgress = useAppStore((s) => s.setTransitionProgress)
  const completeRealmTransition = useAppStore((s) => s.completeRealmTransition)

  const divinePreviewRef = useRef<THREE.Group>(null)
  const twilightPreviewRef = useRef<THREE.Group>(null)
  const constructRef = useRef<THREE.Group>(null)
  const camYRef = useRef({ y: 1.7, z: 0 })

  const godRaysMat = useMemo(() => createGodRaysMaterial('#FCE7B2', 0.28), [])
  useEffect(() => () => godRaysMat.dispose(), [godRaysMat])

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

      // Simultaneous Camera +Y upward launch into Pos 00 (y = 12) for BOTH modes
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

    // Subtle mouse parallax while forward-locked
    const px = state.pointer.x * (isTransitioning ? 0.18 : 0.45)
    const py = state.pointer.y * (isTransitioning ? 0.12 : 0.28)
    camera.position.x = THREE.MathUtils.damp(camera.position.x, px, 5, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, camYRef.current.y + py, 6, dt)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, camYRef.current.z, 6, dt)
    camera.lookAt(px * 0.25, camYRef.current.y + (isTransitioning ? 1.5 * Math.sin(tProg * Math.PI) : 0), -14)

    const previewTarget = isTransitioning ? activeRealm : hoveredRealm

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

    // 3D world construction emergence from below, above, and sides during 3s transition
    if (constructRef.current && isTransitioning) {
      const emerge = THREE.MathUtils.smoothstep(tProg, 0.35, 0.96)
      constructRef.current.position.y = THREE.MathUtils.lerp(-8, 12, emerge)
      constructRef.current.scale.setScalar(0.35 + emerge * 0.65)
    }
  })

  const pillarXs = [-9, -5.5, 5.5, 9]

  return (
    <group>
      {/* Live 3D Preview: Divine Golden Dawn Temple */}
      <group ref={divinePreviewRef} scale={0.001}>
        <mesh position={[0, 4.5, -18]} material={godRaysMat}>
          <planeGeometry args={[28, 18]} />
        </mesh>
        {pillarXs.map((x, idx) => (
          <group key={`d-${idx}`} position={[x, 1.5, -12 - (idx % 2) * 4]}>
            <mesh>
              <cylinderGeometry args={[0.42, 0.52, 11, 14]} />
              <meshStandardMaterial color="#FFF6EC" metalness={0.2} roughness={0.35} />
            </mesh>
            <mesh position={[0, 5.6, 0]}>
              <cylinderGeometry args={[0.72, 0.45, 0.6, 14]} />
              <meshStandardMaterial color="#D4AF37" metalness={0.85} roughness={0.2} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 6.2, -16]}>
          <torusGeometry args={[4.4, 0.14, 16, 64, Math.PI]} />
          <meshStandardMaterial color="#F6D365" emissive="#D4AF37" emissiveIntensity={0.6} metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* Live 3D Preview: Twilight Obsidian Eclipse Ruins */}
      <group ref={twilightPreviewRef} scale={0.001}>
        {pillarXs.map((x, idx) => (
          <group key={`t-${idx}`} position={[x, 1.8, -12 - (idx % 2) * 4]} rotation={[0, 0, idx % 2 === 0 ? 0.08 : -0.09]}>
            <mesh>
              <boxGeometry args={[0.85, 11, 0.85]} />
              <meshStandardMaterial color="#0E0A1A" metalness={0.75} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0, 0.44]}>
              <planeGeometry args={[0.12, 9.5]} />
              <meshBasicMaterial color={idx % 2 === 0 ? '#00F0FF' : '#FF2A85'} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 4.8, -17]}>
          <torusGeometry args={[4.6, 0.09, 16, 72]} />
          <meshBasicMaterial color="#00F0FF" />
        </mesh>
        <mesh position={[0, 4.8, -17.3]}>
          <circleGeometry args={[4.25, 64]} />
          <meshBasicMaterial color="#05040A" />
        </mesh>
      </group>

      {/* Ascending World Construction Rig during TRANSITION_3S */}
      {phase === 'TRANSITION_3S' && (
        <group ref={constructRef} position={[0, -8, -14]}>
          {[-7, -3.5, 3.5, 7].map((x, idx) => (
            <mesh key={`c-${idx}`} position={[x, 0, -idx * 1.4]}>
              <cylinderGeometry args={[0.35, 0.45, 9, 10]} />
              <meshStandardMaterial
                color={activeRealm === 'divine' ? '#FFF4EB' : '#0E0A1A'}
                emissive={activeRealm === 'divine' ? '#D4AF37' : idx % 2 === 0 ? '#00F0FF' : '#FF2A85'}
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
