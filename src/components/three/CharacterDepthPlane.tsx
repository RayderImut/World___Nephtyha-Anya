import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createCorruptedAuraMaterial } from '../../shaders/CorruptedAuraShader'
import type { RealmMode } from '../../types/data'
import { resolveTexture } from '../../utils/AssetRegistry'

export interface CharacterDepthPlaneProps {
  assetPath: string
  realm: RealmMode
  title: string
  subtitle?: string
  width: number
  height: number
  position?: [number, number, number]
  rotation?: [number, number, number]
  anchorY?: number
  scale?: number
  parallaxStrength?: number
  breathingAmplitude?: number
  opacity?: number
  onClick?: () => void
}

/**
 * True 2.5D Depth Layering Pipeline for 100% transparent 3D CGI characters:
 * - [Z-Back  (-0.55)]: Sacred Solar Ring (Divine) / Fractured Eclipse Halo (Twilight)
 * - [Z-Mid   ( 0.00)]: Transparent character plane with breathing + cursor parallax
 * - [Z-Front (+0.45)]: Golden dust motes (Divine) / Corrupted purple smoke aura (Twilight)
 */
export function CharacterDepthPlane({
  assetPath,
  realm,
  title,
  subtitle,
  width,
  height,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  anchorY = 0,
  scale = 1,
  parallaxStrength = 0.22,
  breathingAmplitude = 0.055,
  opacity = 1,
  onClick,
}: CharacterDepthPlaneProps) {
  const rootRef = useRef<THREE.Group>(null)
  const midRef = useRef<THREE.Mesh>(null)
  const backRingRef = useRef<THREE.Mesh>(null)
  const frontParticlesRef = useRef<THREE.InstancedMesh>(null)

  const isDivine = realm === 'divine'

  const texture = useMemo(
    () => resolveTexture(assetPath, realm, 'character', title, subtitle),
    [assetPath, realm, title, subtitle]
  )

  const auraMaterial = useMemo(() => createCorruptedAuraMaterial(0.46), [])
  useEffect(() => () => auraMaterial.dispose(), [auraMaterial])

  const frontMotes = useMemo(() => {
    const count = 16
    return Array.from({ length: count }, (_, i) => ({
      x: ((i * 73) % 100) / 100 - 0.5,
      y: ((i * 41) % 100) / 100 - 0.5,
      z: ((i * 29) % 100) / 100 * 0.28,
      speed: 0.55 + (i % 5) * 0.22,
      phase: i * 1.13,
      size: 0.025 + (i % 4) * 0.012,
    }))
  }, [])

  const dummy = useMemo(() => new THREE.Object3D(), [])

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const elapsed = state.clock.getElapsedTime()

    if (backRingRef.current) {
      backRingRef.current.rotation.z = elapsed * (isDivine ? 0.14 : -0.22)
    }

    if (midRef.current) {
      const targetX = state.pointer.x * parallaxStrength
      const targetY =
        anchorY +
        state.pointer.y * parallaxStrength * 0.65 +
        Math.sin(elapsed * 1.65) * breathingAmplitude
      midRef.current.position.x = THREE.MathUtils.damp(midRef.current.position.x, targetX, 5.5, dt)
      midRef.current.position.y = THREE.MathUtils.damp(midRef.current.position.y, targetY, 5.5, dt)
      midRef.current.rotation.y = THREE.MathUtils.damp(
        midRef.current.rotation.y,
        state.pointer.x * 0.09,
        5.5,
        dt
      )
      midRef.current.rotation.x = THREE.MathUtils.damp(
        midRef.current.rotation.x,
        -state.pointer.y * 0.05,
        5.5,
        dt
      )
    }

    if (!isDivine) {
      auraMaterial.uniforms.uTime.value = elapsed
      auraMaterial.uniforms.uOpacity.value = 0.44 * opacity
    }

    if (frontParticlesRef.current) {
      for (let i = 0; i < frontMotes.length; i++) {
        const m = frontMotes[i]
        const px = m.x * width * 0.92 + Math.sin(elapsed * m.speed + m.phase) * 0.18
        const py = m.y * height * 0.85 + Math.cos(elapsed * m.speed * 0.8 + m.phase) * 0.22
        const pz = 0.42 + m.z
        dummy.position.set(px, py, pz)
        dummy.scale.setScalar(m.size * (0.75 + 0.35 * Math.sin(elapsed * 2.2 + m.phase)))
        dummy.updateMatrix()
        frontParticlesRef.current.setMatrixAt(i, dummy.matrix)
      }
      frontParticlesRef.current.instanceMatrix.needsUpdate = true
    }
  })

  const ringRadius = Math.min(width, height) * 0.42

  return (
    <group ref={rootRef} position={position} rotation={rotation} scale={scale}>
      {/* Z-Back Layer: Architectural / Sacred Halo */}
      <mesh ref={backRingRef} position={[0, anchorY + height * 0.06, -0.55]}>
        <ringGeometry args={[ringRadius * 0.86, ringRadius, 48]} />
        <meshBasicMaterial
          color={isDivine ? '#F6D365' : '#00F0FF'}
          transparent
          opacity={(isDivine ? 0.38 : 0.34) * opacity}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, anchorY + height * 0.06, -0.62]}>
        <ringGeometry args={[ringRadius * 1.12, ringRadius * 1.14, 48]} />
        <meshBasicMaterial
          color={isDivine ? '#3FE0D0' : '#FF2A85'}
          transparent
          opacity={0.28 * opacity}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Z-Mid Layer: 100% Transparent 3D CGI Character Plane */}
      <mesh
        ref={midRef}
        position={[0, anchorY, 0]}
        onClick={
          onClick
            ? (e) => {
                if (e.delta > 5) return
                e.stopPropagation()
                onClick()
              }
            : undefined
        }
      >
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial
          map={texture}
          transparent
          alphaTest={0.02}
          opacity={opacity}
          side={THREE.DoubleSide}
          toneMapped={false}
          fog={false}
        />
      </mesh>

      {/* Z-Front Layer: Foreground Golden Dust (Divine) / Purple Corrupted Smoke (Twilight) */}
      {!isDivine && (
        <mesh position={[0, anchorY + height * 0.14, 0.32]} material={auraMaterial}>
          <planeGeometry args={[width * 1.18, height * 0.82]} />
        </mesh>
      )}

      <instancedMesh
        ref={frontParticlesRef}
        args={[undefined, undefined, frontMotes.length]}
        frustumCulled={false}
      >
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial
          color={isDivine ? '#F6D365' : '#00F0FF'}
          transparent
          opacity={0.78 * opacity}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  )
}
