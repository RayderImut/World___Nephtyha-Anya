import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import gsap from 'gsap'
import { LayoutGrid, Rotate3d } from 'lucide-react'
import * as THREE from 'three'
import { createGodRaysMaterial } from '../../shaders/GodRaysShader'
import { useAppStore } from '../../store/useAppStore'
import type { Gallery360Item } from '../../types/data'
import { resolveTexture, SHARED_ASSETS } from '../../utils/AssetRegistry'
import { CharacterDepthPlane } from './CharacterDepthPlane'

const SKY_DOME_VERTEX = /* glsl */ `
  varying vec3 vWorldPosition;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

const SKY_DOME_FRAGMENT = /* glsl */ `
  varying vec3 vWorldPosition;
  void main() {
    vec3 dir = normalize(vWorldPosition);
    float y = clamp(dir.y, -1.0, 1.0);

    vec3 horizonGold = vec3(0.97, 0.80, 0.40);
    vec3 warmSunlit = vec3(0.99, 0.93, 0.74);
    vec3 softSkyBlue = vec3(0.58, 0.79, 0.96);
    vec3 zenithBlue = vec3(0.42, 0.67, 0.93);

    vec3 col = horizonGold;
    col = mix(col, warmSunlit, smoothstep(-0.04, 0.14, y));
    col = mix(col, softSkyBlue, smoothstep(0.12, 0.38, y));
    col = mix(col, zenithBlue, smoothstep(0.36, 0.82, y));
    gl_FragColor = vec4(col, 1.0);
  }
`

interface GalleryFrameProps {
  item: Gallery360Item
  slotIdx: number
  angle: number
  radius: number
  onSelect: (item: Gallery360Item) => void
}

function Gallery360Frame({ item, slotIdx, angle, radius, onSelect }: GalleryFrameProps) {
  const [hovered, setHovered] = useState(false)
  const meshRef = useRef<THREE.Group>(null)
  const currentRadiusRef = useRef(radius)

  const texture = useMemo(
    () => resolveTexture(item.path, 'divine', 'card', item.title.en, item.subtitle.en, item.index),
    [item]
  )

  const dirX = Math.sin(angle)
  const dirZ = -Math.cos(angle)
  // Distinct alternating up-down zigzag elevation around the 360° ring
  const zigzagOffset = slotIdx % 2 === 0 ? 1.15 : -0.95
  const baseY = 1.85 + zigzagOffset

  useFrame((_, rawDelta) => {
    if (!meshRef.current) return
    const dt = Math.min(rawDelta, 0.05)

    // Smoothly glide closer toward the user & gently enlarge on hover
    const targetRadius = hovered ? radius - 1.85 : radius
    const targetScale = hovered ? 1.14 : 1.0

    currentRadiusRef.current = THREE.MathUtils.damp(currentRadiusRef.current, targetRadius, 7.5, dt)
    meshRef.current.position.set(
      dirX * currentRadiusRef.current,
      baseY,
      dirZ * currentRadiusRef.current
    )
    meshRef.current.scale.setScalar(
      THREE.MathUtils.damp(meshRef.current.scale.x, targetScale, 8, dt)
    )
  })

  return (
    <group
      ref={meshRef}
      position={[dirX * radius, baseY, dirZ * radius]}
      rotation={[0, -angle, 0]}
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
        if (e.delta > 6) return
        e.stopPropagation()
        onSelect(item)
      }}
    >
      {/* Warm Golden Hairline Frame */}
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[3.58, 4.44]} />
        <meshBasicMaterial
          color={hovered ? '#FFF0A8' : '#E8C15A'}
          transparent
          opacity={hovered ? 0.94 : 0.38}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh>
        <planeGeometry args={[3.4, 4.25]} />
        <meshBasicMaterial
          map={texture}
          transparent
          opacity={1}
          side={THREE.DoubleSide}
          toneMapped={false}
          fog={false}
        />
      </mesh>
    </group>
  )
}

interface PyramidProps {
  position: [number, number, number]
  radius: number
  height: number
  withHalo?: boolean
}

function DistantEgyptianPyramid({ position, radius, height, withHalo = false }: PyramidProps) {
  const haloRef = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    if (haloRef.current) {
      haloRef.current.rotation.z = state.clock.getElapsedTime() * 0.25
    }
  })

  const capHeight = height * 0.16
  const bodyHeight = height - capHeight

  return (
    <group position={position}>
      {/* Golden Limestone Pyramid Body */}
      <mesh position={[0, bodyHeight * 0.5, 0]} rotation={[0, Math.PI / 4, 0]}>
        <cylinderGeometry args={[radius * 0.16, radius, bodyHeight, 4]} />
        <meshStandardMaterial color="#E7BF62" roughness={0.62} metalness={0.18} />
      </mesh>

      {/* Gleaming Gold-Leaf Pyramidion Capstone */}
      <mesh position={[0, bodyHeight + capHeight * 0.5, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[radius * 0.165, capHeight, 4]} />
        <meshStandardMaterial
          color="#FFF2A6"
          emissive="#F6D365"
          emissiveIntensity={0.75}
          metalness={0.92}
          roughness={0.12}
        />
      </mesh>

      {withHalo && (
        <mesh ref={haloRef} position={[0, height + 2.6, 0]}>
          <torusGeometry args={[2.6, 0.1, 16, 64]} />
          <meshBasicMaterial color="#FFF099" />
        </mesh>
      )}
    </group>
  )
}

/**
 * Phase 1: Pos Cover — Bright Sunlit Golden 360° Spatial Entrance
 * - Bright sunlit golden-yellow sky dome, drifting 3D fluffy clouds, volumetric God Rays,
 *   and monumental distant 3D Egyptian Pyramids on the forward horizon.
 * - Floating borderless 2-column composition in 3D space (`z = -6.8`, NOT glued to screen):
 *   Left = Borderless identity & stats | Right = Large 16:9 transparent main Cover image.
 * - Surrounding 20-photo 360° ring starts ONLY to the sides (`±62°..180°`) — zero photos behind
 *   the front explanation or main photo.
 * - Moving/playing with the cursor rotates 360° smoothly; scrolling down enters Dashboard directly.
/**
 * Zero-Lag Interactive Desert Sand Floor:
 * - Uses a pre-allocated pool (4 expanding golden sand ripples + 1 single Points draw call for 32 sand motes).
 * - Clicking anywhere on the desert sand (ignoring drags) spawns a golden sand-wave ripple & swirling dust burst.
 */
function DesertSandInteractiveFloor() {
  const RIPPLE_POOL = 4
  const PARTICLE_COUNT = 32

  const ringRefs = useRef<Array<THREE.Mesh | null>>([])
  const rippleStateRef = useRef(
    Array.from({ length: RIPPLE_POOL }, () => ({ active: false, age: 0, x: 0, z: 0 }))
  )
  const nextRippleIdxRef = useRef(0)

  const pointsRef = useRef<THREE.Points>(null)
  const { positions, velocities, ages } = useMemo(() => {
    const pos = new Float32Array(PARTICLE_COUNT * 3)
    const vel = new Float32Array(PARTICLE_COUNT * 3)
    const age = new Float32Array(PARTICLE_COUNT)
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      pos[i * 3 + 1] = -999
      age[i] = 99
    }
    return { positions: pos, velocities: vel, ages: age }
  }, [])

  const spawnSandBurst = (px: number, pz: number) => {
    // 1. Activate next pre-allocated golden sand ripple ring
    const idx = nextRippleIdxRef.current % RIPPLE_POOL
    nextRippleIdxRef.current += 1
    rippleStateRef.current[idx] = { active: true, age: 0, x: px, z: pz }

    // 2. Activate a 16-grain swirling sand puff from the pre-allocated particle pool
    const baseOffset = (idx % 2) * 16
    for (let i = 0; i < 16; i++) {
      const pIdx = baseOffset + i
      const ang = (i / 16) * Math.PI * 2 + (idx * 0.4)
      const spd = 1.6 + (i % 4) * 0.65
      positions[pIdx * 3] = px + Math.cos(ang) * 0.25
      positions[pIdx * 3 + 1] = -4.05
      positions[pIdx * 3 + 2] = pz + Math.sin(ang) * 0.25
      velocities[pIdx * 3] = Math.cos(ang) * spd
      velocities[pIdx * 3 + 1] = 2.6 + (i % 3) * 0.9
      velocities[pIdx * 3 + 2] = Math.sin(ang) * spd
      ages[pIdx] = 0
    }
    if (pointsRef.current) {
      ;(pointsRef.current.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true
    }
  }

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)

    // Update pooled sand ripples
    for (let i = 0; i < RIPPLE_POOL; i++) {
      const st = rippleStateRef.current[i]
      const mesh = ringRefs.current[i]
      if (!mesh) continue
      if (!st.active) {
        mesh.visible = false
        continue
      }
      st.age += dt
      const dur = 1.15
      if (st.age >= dur) {
        st.active = false
        mesh.visible = false
        continue
      }
      const p = st.age / dur
      mesh.visible = true
      mesh.position.set(st.x, -4.14, st.z)
      const sc = 0.45 + p * 5.2
      mesh.scale.set(sc, sc, 1)
      const mat = mesh.material as THREE.MeshBasicMaterial
      mat.opacity = (1 - p) * 0.68
    }

    // Update pooled rising golden sand grains
    const pts = pointsRef.current
    if (!pts) return
    let dirty = false
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      if (ages[i] >= 1.2) continue
      ages[i] += dt
      dirty = true
      if (ages[i] >= 1.2) {
        positions[i * 3 + 1] = -999
        continue
      }
      velocities[i * 3 + 1] -= 4.2 * dt // gentle gravity arc
      positions[i * 3] += velocities[i * 3] * dt
      positions[i * 3 + 1] += velocities[i * 3 + 1] * dt
      positions[i * 3 + 2] += velocities[i * 3 + 2] * dt
    }
    if (dirty) {
      ;(pts.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true
    }
  })

  return (
    <group>
      {/* Clickable Sunlit Golden Desert Floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -4.2, 0]}
        onClick={(e) => {
          if (e.delta > 6) return
          e.stopPropagation()
          spawnSandBurst(e.point.x, e.point.z)
        }}
      >
        <circleGeometry args={[210, 64]} />
        <meshStandardMaterial color="#F6D884" roughness={0.88} metalness={0.05} />
      </mesh>

      {/* Pre-allocated Golden Sand Wave Ripples */}
      {Array.from({ length: RIPPLE_POOL }).map((_, i) => (
        <mesh
          key={`sand-ring-${i}`}
          ref={(el) => {
            ringRefs.current[i] = el
          }}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
        >
          <ringGeometry args={[0.72, 1.0, 32]} />
          <meshBasicMaterial
            color="#FFF2B8"
            transparent
            opacity={0}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Single-Draw-Call Swirling Golden Sand Dust Motes */}
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#FFE394"
          size={0.42}
          transparent
          opacity={0.88}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
    </group>
  )
}

export function Cover360Scene() {
  const { camera } = useThree()
  const galleryItems = useAppStore((s) => s.data.gallery360?.items ?? [])
  const biodata = useAppStore((s) => s.data.biodata)
  const lang = useAppStore((s) => s.lang)
  const setLightboxItem = useAppStore((s) => s.setLightboxItem)
  const returnToDashboardPortal = useAppStore((s) => s.returnToDashboardPortal)

  const yawRef = useRef(0)
  const pitchRef = useRef(0)
  const targetYawRef = useRef(0)
  const targetPitchRef = useRef(0)
  const isDraggingRef = useRef(false)
  const lastPointerRef = useRef({ x: 0, y: 0 })
  const touchStartRef = useRef({ x: 0, y: 0 })
  const eulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'))

  const cloudsGroupRef = useRef<THREE.Group>(null)
  const solarRingsRef = useRef<THREE.Group>(null)

  const skyDomeMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_DOME_VERTEX,
        fragmentShader: SKY_DOME_FRAGMENT,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    []
  )
  const godRaysMat = useMemo(() => createGodRaysMaterial('#FFF1B8', 0.34), [])

  useEffect(() => {
    return () => {
      skyDomeMat.dispose()
      godRaysMat.dispose()
    }
  }, [skyDomeMat, godRaysMat])

  useEffect(() => {
    camera.position.set(0, 1.7, 0)

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest('button, a, input, label')) return
      isDraggingRef.current = true
      lastPointerRef.current = { x: e.clientX, y: e.clientY }
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return
      const sens = useAppStore.getState().lookSensitivity
      const dx = e.clientX - lastPointerRef.current.x
      const dy = e.clientY - lastPointerRef.current.y
      lastPointerRef.current = { x: e.clientX, y: e.clientY }
      targetYawRef.current += dx * 0.0052 * sens
      targetPitchRef.current = THREE.MathUtils.clamp(
        targetPitchRef.current + dy * 0.0034 * sens,
        -0.42,
        0.42
      )
    }

    const onPointerUp = () => {
      isDraggingRef.current = false
    }

    const onPointerLeave = () => {
      isDraggingRef.current = false
    }

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 0) return
      touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    }

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0 || useAppStore.getState().lightboxItem) return
      const dx = e.touches[0].clientX - touchStartRef.current.x
      const dy = e.touches[0].clientY - touchStartRef.current.y
      const sens = useAppStore.getState().lookSensitivity
      targetYawRef.current += dx * 0.0052 * sens
      targetPitchRef.current = THREE.MathUtils.clamp(
        targetPitchRef.current + dy * 0.003 * sens,
        -0.42,
        0.42
      )
      touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    }

    const onResetView = () => {
      const twoPi = Math.PI * 2
      targetYawRef.current = Math.round(targetYawRef.current / twoPi) * twoPi
      targetPitchRef.current = 0
    }

    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    window.addEventListener('mouseleave', onPointerLeave)
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('nephthya:reset-cover-view', onResetView)

    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      window.removeEventListener('mouseleave', onPointerLeave)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('nephthya:reset-cover-view', onResetView)
      document.body.style.cursor = 'auto'
    }
  }, [camera])

  // Procedural 3D Fluffy Sky Clouds distributed around the sunlit sky dome
  const cloudClusters = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2 + 0.18
        const dist = 42 + (i % 4) * 12
        return {
          baseAngle: angle,
          dist,
          y: 11 + (i % 5) * 2.8,
          scale: 1.0 + (i % 3) * 0.35,
          speed: 0.008 + (i % 4) * 0.003,
        }
      }),
    []
  )

  const [hoverDashBtn, setHoverDashBtn] = useState(false)
  const isTransitioningOutRef = useRef(false)
  const camGlideRef = useRef({ y: 2.25, z: -3.6 })

  // Smooth portal emergence glide whenever entering Cover (from Preloader or returning from Dashboard)
  useEffect(() => {
    isTransitioningOutRef.current = false
    camGlideRef.current = { y: 2.35, z: -5.8 }
    camera.position.set(0, 2.35, -5.8)
    const arrival = gsap.to(camGlideRef.current, {
      y: 1.7,
      z: 0,
      duration: 0.98,
      ease: 'power3.out',
    })
    return () => {
      arrival.kill()
    }
  }, [camera])

  const handleEnterDashboard = () => {
    if (isTransitioningOutRef.current) return
    isTransitioningOutRef.current = true
    const twoPi = Math.PI * 2
    targetYawRef.current = Math.round(targetYawRef.current / twoPi) * twoPi
    targetPitchRef.current = 0

    window.setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent('nephthya:portal-veil', { detail: { direction: 'to-dashboard' } })
      )
    }, 340)

    gsap.to(camGlideRef.current, {
      y: 2.35,
      z: -6.4,
      duration: 0.88,
      ease: 'power3.inOut',
      onComplete: () => {
        returnToDashboardPortal()
      },
    })
  }

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)

    // Strictly manual drag-driven yaw/pitch — zero automatic rotation when moving cursor
    yawRef.current = THREE.MathUtils.damp(yawRef.current, targetYawRef.current, 6.5, dt)
    pitchRef.current = THREE.MathUtils.damp(pitchRef.current, targetPitchRef.current, 6.5, dt)

    eulerRef.current.set(pitchRef.current, yawRef.current, 0, 'YXZ')
    camera.quaternion.setFromEuler(eulerRef.current)
    camera.position.x = THREE.MathUtils.damp(camera.position.x, 0, 6, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, camGlideRef.current.y, 7, dt)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, camGlideRef.current.z, 7, dt)

    godRaysMat.uniforms.uTime.value += dt
    if (cloudsGroupRef.current) {
      cloudsGroupRef.current.rotation.y += dt * 0.012
    }
    if (solarRingsRef.current) {
      solarRingsRef.current.rotation.z += dt * 0.16
      solarRingsRef.current.rotation.y = Math.sin(godRaysMat.uniforms.uTime.value * 0.4) * 0.22
    }
  })

  const handleSelect = (item: Gallery360Item) => {
    setLightboxItem({
      title: item.title[lang],
      subtitle: item.subtitle[lang],
      caption: item.caption[lang],
      assetPath: item.path,
      realm: 'divine',
      variant: 'card',
      slotIndex: item.index,
    })
  }

  // Distribute 20 casual photos ONLY along the sides & back (±62° -> 180°),
  // leaving the entire front floating block (text + main photo + distant pyramids) 100% clear!
  const ringFrames = useMemo(() => {
    const count = galleryItems.length
    if (count === 0) return []
    const startAngle = 1.08
    const endAngle = Math.PI * 2 - 1.08
    return galleryItems.map((item, idx) => {
      const ratio = count > 1 ? idx / (count - 1) : 0
      const angle = startAngle + ratio * (endAngle - startAngle)
      return { item, angle }
    })
  }, [galleryItems])

  return (
    <group>
      {/* Bright Sunlit Golden-Yellow Sky Dome */}
      <mesh material={skyDomeMat}>
        <sphereGeometry args={[240, 32, 24]} />
      </mesh>

      {/* Interactive Sunlit Golden Desert Floor — Click on sand for zero-lag sand ripple & dust burst */}
      <DesertSandInteractiveFloor />

      {/* Sanctuary Golden Astrolabe Floor Rings beneath the visitor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.45, 0]}>
        <ringGeometry args={[7.4, 11.6, 96]} />
        <meshBasicMaterial color="#D4AF37" transparent opacity={0.18} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.44, 0]}>
        <ringGeometry args={[11.6, 11.78, 96]} />
        <meshBasicMaterial color="#3FE0D0" transparent opacity={0.34} side={THREE.DoubleSide} />
      </mesh>

      {/* Radiant 3D Golden Sun, Astrolabe Rings & Volumetric God Rays in Forward Sky */}
      <group position={[15, 25, -88]}>
        <mesh>
          <circleGeometry args={[6.2, 48]} />
          <meshBasicMaterial color="#FFF7C2" />
        </mesh>
        <group ref={solarRingsRef}>
          <mesh>
            <torusGeometry args={[8.4, 0.14, 16, 72]} />
            <meshBasicMaterial color="#F6D365" />
          </mesh>
          <mesh rotation={[0.4, 0.3, 0]}>
            <torusGeometry args={[10.6, 0.09, 16, 72]} />
            <meshBasicMaterial color="#FFF3B0" />
          </mesh>
        </group>
        <mesh position={[-4, -12, 4]} rotation={[0, 0, -0.22]} material={godRaysMat}>
          <planeGeometry args={[46, 42]} />
        </mesh>
      </group>

      {/* Rich 360° Desert Field of 18 Varied 3D Egyptian Pyramids (Small, Medium & Monumental) */}
      {[
        // Iconic forward horizon trio
        { pos: [-26, -4.2, -82] as [number, number, number], r: 13.5, h: 17.5, halo: false },
        { pos: [-2, -4.2, -108] as [number, number, number], r: 22.0, h: 28.0, halo: true },
        { pos: [26, -4.2, -78] as [number, number, number], r: 12.0, h: 15.5, halo: false },
        // Scattered small, medium & giant pyramids across random distances & angles all around 360°
        { pos: [-54, -4.2, -96] as [number, number, number], r: 18.0, h: 23.0, halo: false },
        { pos: [-40, -4.2, -56] as [number, number, number], r: 7.2, h: 9.2, halo: false },
        { pos: [44, -4.2, -62] as [number, number, number], r: 8.5, h: 10.8, halo: false },
        { pos: [64, -4.2, -104] as [number, number, number], r: 19.5, h: 25.0, halo: false },
        { pos: [-78, -4.2, -38] as [number, number, number], r: 15.0, h: 19.0, halo: false },
        { pos: [-66, -4.2, 8] as [number, number, number], r: 9.0, h: 11.4, halo: false },
        { pos: [-92, -4.2, 42] as [number, number, number], r: 21.0, h: 26.5, halo: false },
        { pos: [-48, -4.2, 74] as [number, number, number], r: 11.5, h: 14.5, halo: false },
        { pos: [-16, -4.2, 98] as [number, number, number], r: 17.0, h: 22.0, halo: true },
        { pos: [14, -4.2, 66] as [number, number, number], r: 6.8, h: 8.6, halo: false },
        { pos: [46, -4.2, 88] as [number, number, number], r: 16.5, h: 21.2, halo: false },
        { pos: [76, -4.2, 46] as [number, number, number], r: 10.2, h: 13.0, halo: false },
        { pos: [88, -4.2, -12] as [number, number, number], r: 20.5, h: 26.0, halo: false },
        { pos: [52, -4.2, -26] as [number, number, number], r: 6.2, h: 7.8, halo: false },
        { pos: [-18, -4.2, -52] as [number, number, number], r: 5.4, h: 6.9, halo: false },
      ].map((pyr, idx) => (
        <DistantEgyptianPyramid
          key={`pyr-${idx}`}
          position={pyr.pos}
          radius={pyr.r}
          height={pyr.h}
          withHalo={pyr.halo}
        />
      ))}

      {/* Distant Flanking Golden Obelisks */}
      {[-12, 12].map((ox, idx) => (
        <group key={`ob-${idx}`} position={[ox, -4.2, -52]}>
          <mesh position={[0, 4.5, 0]}>
            <cylinderGeometry args={[0.32, 0.62, 9, 4]} />
            <meshStandardMaterial color="#E9C46A" metalness={0.55} roughness={0.32} />
          </mesh>
          <mesh position={[0, 9.5, 0]}>
            <coneGeometry args={[0.33, 1.0, 4]} />
            <meshBasicMaterial color="#FFF1A8" />
          </mesh>
        </group>
      ))}

      {/* Drifting Fluffy 3D Sky Clouds */}
      <group ref={cloudsGroupRef}>
        {cloudClusters.map((c, idx) => {
          const cx = Math.sin(c.baseAngle) * c.dist
          const cz = -Math.cos(c.baseAngle) * c.dist
          return (
            <group
              key={`cloud-${idx}`}
              position={[cx, c.y, cz]}
              rotation={[0, -c.baseAngle, 0]}
              scale={c.scale}
            >
              <mesh position={[0, 0, 0]} scale={[3.4, 1.15, 1.6]}>
                <sphereGeometry args={[1, 16, 12]} />
                <meshStandardMaterial
                  color="#FFFFFF"
                  emissive="#FFF3C4"
                  emissiveIntensity={0.32}
                  roughness={0.95}
                  transparent
                  opacity={0.86}
                />
              </mesh>
              <mesh position={[-1.9, -0.22, 0.2]} scale={[2.1, 0.85, 1.3]}>
                <sphereGeometry args={[1, 14, 10]} />
                <meshStandardMaterial
                  color="#FFFDF5"
                  emissive="#FFEAA0"
                  emissiveIntensity={0.28}
                  roughness={0.95}
                  transparent
                  opacity={0.82}
                />
              </mesh>
              <mesh position={[1.95, -0.18, -0.15]} scale={[2.3, 0.92, 1.35]}>
                <sphereGeometry args={[1, 14, 10]} />
                <meshStandardMaterial
                  color="#FFFDF5"
                  emissive="#FFEAA0"
                  emissiveIntensity={0.28}
                  roughness={0.95}
                  transparent
                  opacity={0.82}
                />
              </mesh>
            </group>
          )
        })}
      </group>

      {/* =====================================================================
          FRONT FLOATING BORDERLESS 2-COLUMN COMPOSITION IN 3D WORLD SPACE
          Left: Floating Explanation | Right: Large 16:9 Main Cover Photo
         ===================================================================== */}
      <Html
        transform
        distanceFactor={4.6}
        position={[-3.25, 1.72, -9.6]}
        rotation={[0, 0.05, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div className="spatial-info-veil w-[560px] select-none space-y-3.5 text-[#2C1E16]">
          {/* Interactive Visual Badge alerting visitors about the 360° surrounding gallery */}
          <div style={{ pointerEvents: 'auto' }}>
            <button
              type="button"
              onClick={() => {
                targetYawRef.current += 0.42
              }}
              className="group inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-bold tracking-[0.2em] uppercase transition-all duration-300 hover:scale-[1.04]"
              style={{
                background:
                  'linear-gradient(135deg, rgba(255, 250, 232, 0.88), rgba(224, 242, 254, 0.84))',
                border: '1px solid rgba(184, 131, 20, 0.45)',
                color: '#7A520B',
                boxShadow: '0 6px 20px -6px rgba(184, 131, 20, 0.35)',
              }}
            >
              <Rotate3d className="h-3.5 w-3.5 text-[#B5830E] transition-transform duration-500 group-hover:rotate-180" />
              <span>{lang === 'id' ? 'Putar Gambar 360 Derajat' : 'Rotate 360° Gallery'}</span>
            </button>
          </div>

          <p className="borderless-eyebrow text-[11px] text-[#9A6B12]">
            UVER ID · 3RD GENERATION · ☀️☥
          </p>

          <h1 className="borderless-heading text-4xl font-bold text-[#2C1E16]">
            Nephthya Anya
          </h1>

          <div className="hairline-rule w-56" />

          <p className="borderless-body text-[14px] leading-relaxed text-[#3A271B]">
            {biodata?.intro.summary[lang] ??
              "Twilight's Shroud of The Endless Sky — Nephthya Anya, UVER ID 3rd Generation VTuber."}
          </p>

          <div className="flex items-center gap-8 pt-1">
            {(biodata?.stats ?? [])
              .filter((st) => st.key !== 'languages')
              .map((st) => (
                <div key={st.key}>
                  <div className="borderless-eyebrow text-[9.5px] text-[#9A6B12]">{st.label[lang]}</div>
                  <div className="font-display text-sm font-bold text-[#2C1E16] mt-0.5">
                    {st.value[lang]}
                  </div>
                </div>
              ))}
          </div>

          <div className="pt-2">
            <div
              className="relative inline-block"
              style={{ pointerEvents: 'auto' }}
              onMouseEnter={() => setHoverDashBtn(true)}
              onMouseLeave={() => setHoverDashBtn(false)}
            >
              <button
                id="enter-dashboard-btn"
                type="button"
                onClick={handleEnterDashboard}
                aria-label={
                  lang === 'id'
                    ? 'Masuk ke Mode Dashboard Pemilihan Karakter'
                    : 'Enter Character Selection Dashboard Mode'
                }
                className="editorial-cta text-xs text-[#7A520B] p-2.5"
              >
                <LayoutGrid className="h-5 w-5" />
              </button>

              {hoverDashBtn && (
                <div
                  role="tooltip"
                  className="pointer-events-none absolute left-0 top-full mt-2.5 w-64 rounded-xl px-4 py-3 shadow-2xl backdrop-blur-md transition-all duration-200 z-40"
                  style={{
                    background: 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.94))',
                    border: '1px solid rgba(184, 131, 20, 0.45)',
                    color: '#2A1C13',
                  }}
                >
                  <p className="font-display text-[10px] font-bold tracking-[0.2em] uppercase text-[#9A6B12]">
                    {lang === 'id' ? 'Masuk ke Mode Dashboard' : 'Enter Dashboard Mode'}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#4E3624]">
                    {lang === 'id'
                      ? 'Buka ruang pemilihan karakter & tema Mode Divine atau Twilight.'
                      : 'Open the character & Dual-Realm Mode Divine / Twilight selection portal.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </Html>

      {/* Right Side of Front Floating Block: Grand 16:9 Transparent Main Cover Character (~1.25x Larger than Info Panel, Clickable) */}
      <CharacterDepthPlane
        assetPath={SHARED_ASSETS.cover_main.path}
        realm="divine"
        title={SHARED_ASSETS.cover_main.title}
        subtitle={SHARED_ASSETS.cover_main.subtitle}
        width={10.8}
        height={6.08}
        position={[4.55, 2.05, -9.1]}
        rotation={[0, -0.34, 0]}
        parallaxStrength={0.1}
        breathingAmplitude={0.045}
        onClick={() =>
          setLightboxItem({
            title:
              lang === 'id'
                ? 'Kostum Default Nephthya Anya'
                : 'Nephthya Anya Default Costume',
            subtitle: 'UVER ID · 3RD GENERATION · OFFICIAL DEFAULT THEME',
            caption:
              lang === 'id'
                ? 'Ini adalah kostum default resmi dari tema VTuber Nephthya Anya, memadukan balutan emas Mesir kuno dengan karisma sang Dewi Nephthys.'
                : 'This is the official default costume of VTuber Nephthya Anya, blending ancient Egyptian gold regalia with Goddess Nephthys’ radiance.',
            assetPath: SHARED_ASSETS.cover_main.path,
            realm: 'divine',
            variant: 'character',
            slotIndex: 0,
          })
        }
      />

      {/* Surrounding 360° Ring of Large Zigzag Classic Photos (Zero Behind Main Stage) */}
      {ringFrames.map(({ item, angle }, idx) => (
        <Gallery360Frame
          key={item.id}
          item={item}
          slotIdx={idx}
          angle={angle}
          radius={15.4}
          onSelect={handleSelect}
        />
      ))}
    </group>
  )
}
