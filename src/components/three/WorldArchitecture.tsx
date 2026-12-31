import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createGodRaysMaterial } from '../../shaders/GodRaysShader'
import { createLoopPortalMaterial } from '../../shaders/LoopPortalShader'
import { useAppStore } from '../../store/useAppStore'
import { getCameraCurve, getStationCameraAnchor } from '../../utils/CameraPaths'

const PILLAR_INSTANCES = 44
const AMBIENT_INSTANCES = 140

/**
 * WorldArchitecture:
 * - Flanking Golden Temple Pillars on the left & right sides (Divine) / Moonlit Obsidian
 *   Monoliths (Twilight) framing the spatial journey (hidden inside Pos 04 gallery room).
 * - Floating golden lotus petals & God Rays (Divine) vs moonlit crystal shards (Twilight).
 * - LoopPortalShader gate on the Pos 07 -> Pos 00 return arc.
 */
export function WorldArchitecture() {
  const activeRealm = useAppStore((s) => s.activeRealm)
  const isInsidePos04 = useAppStore((s) => s.isInsidePos04)
  const pos07SkyView = useAppStore((s) => s.pos07SkyView)
  const isDivine = activeRealm === 'divine'

  const pillarsRef = useRef<THREE.InstancedMesh>(null)
  const motesRef = useRef<THREE.InstancedMesh>(null)
  const portalMeshRef = useRef<THREE.Mesh>(null)

  const godRaysMat = useMemo(() => createGodRaysMaterial('#FCE7B2', 0.18), [])
  const loopPortalMat = useMemo(() => createLoopPortalMaterial(true), [])

  useEffect(() => {
    return () => {
      godRaysMat.dispose()
      loopPortalMat.dispose()
    }
  }, [godRaysMat, loopPortalMat])

  const pillarTransforms = useMemo(() => {
    const curve = getCameraCurve(activeRealm)
    const items: Array<{ pos: THREE.Vector3; rotZ: number; scaleY: number }> = []
    for (let i = 0; i < PILLAR_INSTANCES; i++) {
      const u = (i / PILLAR_INSTANCES) * 0.875
      const pt = curve.getPoint(u)
      const side = i % 2 === 0 ? -1 : 1
      // Wide flanking side placement so the center vista in front of the visitor is always open
      const offsetX = side * (14.5 + (i % 3) * 3.6)
      const offsetY = isDivine ? -3.2 : -2.0 + ((i % 4) - 1.5) * 2.0
      items.push({
        pos: new THREE.Vector3(pt.x + offsetX, pt.y + offsetY, pt.z - 5),
        rotZ: isDivine ? 0 : side * (0.05 + (i % 3) * 0.04),
        scaleY: 0.8 + (i % 5) * 0.22,
      })
    }
    return items
  }, [activeRealm, isDivine])

  const moteSeeds = useMemo(() => {
    const curve = getCameraCurve(activeRealm)
    return Array.from({ length: AMBIENT_INSTANCES }, (_, i) => {
      const u = i / AMBIENT_INSTANCES
      const pt = curve.getPoint(u)
      return {
        base: new THREE.Vector3(
          pt.x + (((i * 67) % 36) - 18),
          pt.y + (((i * 43) % 20) - 10),
          pt.z + (((i * 29) % 24) - 12)
        ),
        speed: 0.35 + (i % 6) * 0.14,
        phase: i * 0.91,
        scale: 0.08 + (i % 4) * 0.055,
      }
    })
  }, [activeRealm])

  const dummy = useMemo(() => new THREE.Object3D(), [])

  useEffect(() => {
    if (!pillarsRef.current) return
    pillarTransforms.forEach((p, idx) => {
      dummy.position.copy(p.pos)
      dummy.rotation.set(0, idx * 0.35, p.rotZ)
      dummy.scale.set(1, p.scaleY, 1)
      dummy.updateMatrix()
      pillarsRef.current?.setMatrixAt(idx, dummy.matrix)
    })
    pillarsRef.current.instanceMatrix.needsUpdate = true
  }, [pillarTransforms, dummy, isInsidePos04])

  const loopPortalPos = useMemo(() => {
    const pos7 = getStationCameraAnchor(activeRealm, 7)
    return new THREE.Vector3(pos7.x + (isDivine ? 16 : -16), pos7.y - 4, pos7.z + 24)
  }, [activeRealm, isDivine])

  useFrame((state) => {
    const elapsed = state.clock.getElapsedTime()
    const loopIntensity = useAppStore.getState().loopPortalIntensity

    godRaysMat.uniforms.uTime.value = elapsed
    loopPortalMat.uniforms.uTime.value = elapsed
    loopPortalMat.uniforms.uIsDivine.value = isDivine ? 1.0 : 0.0
    loopPortalMat.uniforms.uIntensity.value = Math.max(0.35, loopIntensity)

    if (portalMeshRef.current) {
      portalMeshRef.current.rotation.z = elapsed * (isDivine ? 0.12 : -0.25)
    }

    if (motesRef.current) {
      for (let i = 0; i < moteSeeds.length; i++) {
        const m = moteSeeds[i]
        dummy.position.set(
          m.base.x + Math.sin(elapsed * m.speed + m.phase) * 1.1,
          m.base.y + Math.cos(elapsed * m.speed * 0.7 + m.phase) * 0.9,
          m.base.z
        )
        dummy.rotation.set(elapsed * 0.4 + m.phase, elapsed * 0.3, m.phase)
        dummy.scale.set(m.scale, isDivine ? m.scale * 0.35 : m.scale * 1.25, m.scale)
        dummy.updateMatrix()
        motesRef.current.setMatrixAt(i, dummy.matrix)
      }
      motesRef.current.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group>
      {/* Flanking Golden / Obsidian Side Pillars (hidden inside Pos 04 Gallery & Pos 07 Sky Views) */}
      <instancedMesh
        ref={pillarsRef}
        visible={!isInsidePos04 && pos07SkyView === null}
        args={[undefined, undefined, PILLAR_INSTANCES]}
        frustumCulled={false}
      >
        {isDivine ? (
          <cylinderGeometry args={[0.55, 0.72, 18, 14]} />
        ) : (
          <boxGeometry args={[1.15, 19, 1.15]} />
        )}
        <meshStandardMaterial
          color={isDivine ? '#F4CF72' : '#22283C'}
          emissive={isDivine ? '#D4AF37' : '#5CEEFF'}
          emissiveIntensity={isDivine ? 0.18 : 0.16}
          metalness={isDivine ? 0.55 : 0.78}
          roughness={isDivine ? 0.32 : 0.28}
        />
      </instancedMesh>

      {/* Instanced Golden Lotus Petals (Divine) / Luminous Moonlit Crystal Shards (Twilight) */}
      <instancedMesh
        ref={motesRef}
        args={[undefined, undefined, AMBIENT_INSTANCES]}
        frustumCulled={false}
      >
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial
          color={isDivine ? '#F0C45A' : '#A8E8FF'}
          transparent
          opacity={isDivine ? 0.62 : 0.72}
          depthWrite={false}
        />
      </instancedMesh>

      {/* Subtle Volumetric God Rays Overhead in Divine Mode */}
      {isDivine && (
        <group position={[0, 32, -96]}>
          <mesh position={[-16, 12, 60]} rotation={[0, 0.25, -0.18]} material={godRaysMat}>
            <planeGeometry args={[36, 48]} />
          </mesh>
          <mesh position={[18, 22, -110]} rotation={[0, -0.25, 0.14]} material={godRaysMat}>
            <planeGeometry args={[42, 54]} />
          </mesh>
        </group>
      )}

      {/* Seamless Loop Portal Gate (Pos 07 -> Pos 00) */}
      <mesh ref={portalMeshRef} position={loopPortalPos} material={loopPortalMat}>
        <planeGeometry args={[28, 28]} />
      </mesh>
    </group>
  )
}
