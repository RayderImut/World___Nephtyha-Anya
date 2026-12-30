import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import * as THREE from 'three'
import { createAstralParticleMaterial } from '../../shaders/AstralParticleShader'
import { useAppStore } from '../../store/useAppStore'
import { resolveTexture, SHARED_ASSETS } from '../../utils/AssetRegistry'

const PARTICLE_COUNT = 260

const PRELOADER_SKY_VERTEX = /* glsl */ `
  varying vec3 vLocalDir;
  void main() {
    vLocalDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/**
 * Bright, soft, luminous sunrise loading atmosphere:
 * Pure soft white -> gentle cream yellow -> vivid golden yellow -> sharp-yet-soft warm orange.
 */
const PRELOADER_SKY_FRAGMENT = /* glsl */ `
  varying vec3 vLocalDir;
  void main() {
    float y = clamp(vLocalDir.y, -1.0, 1.0);

    vec3 sharpWarmOrange = vec3(0.96, 0.56, 0.24);
    vec3 vividYellow = vec3(0.98, 0.80, 0.30);
    vec3 softYellow = vec3(0.99, 0.94, 0.74);
    vec3 softWhite = vec3(1.0, 0.99, 0.96);

    vec3 col = sharpWarmOrange;
    col = mix(col, vividYellow, smoothstep(-0.45, -0.05, y));
    col = mix(col, softYellow, smoothstep(-0.05, 0.22, y));
    col = mix(col, softWhite, smoothstep(0.22, 0.72, y));

    gl_FragColor = vec4(col, 1.0);
  }
`

/**
 * Phase 0: Preloader — Bright Luminous Sunrise Astral Awakening
 * - Soft white, gentle yellow, vivid yellow, and sharp-yet-soft warm orange atmosphere.
 * - Preloads Cover + 20 Gallery360 textures (NEVER Pos 04's 100+ images).
 */
export function Preloader3D() {
  const { camera } = useThree()
  const emblemRef = useRef<THREE.Group>(null)
  const glyphRingRef = useRef<THREE.Mesh>(null)
  const outerRingRef = useRef<THREE.Mesh>(null)
  const progressRef = useRef(0)
  const dropTriggeredRef = useRef(false)

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PRELOADER_SKY_VERTEX,
        fragmentShader: PRELOADER_SKY_FRAGMENT,
        side: THREE.BackSide,
        depthWrite: false,
        toneMapped: false,
      }),
    []
  )

  useEffect(() => {
    const manager = new THREE.LoadingManager()
    let realRatio = 1

    manager.onProgress = (_url, loaded, total) => {
      realRatio = total > 0 ? loaded / total : 1
    }
    manager.onLoad = () => {
      realRatio = 1
    }

    // Preload cover_main + any already-hydrated gallery360 items (never Pos 04's 100+ images)
    resolveTexture(
      SHARED_ASSETS.cover_main.path,
      'divine',
      'character',
      SHARED_ASSETS.cover_main.title,
      SHARED_ASSETS.cover_main.subtitle,
      1,
      manager
    )
    const items = useAppStore.getState().data.gallery360?.items ?? []
    items.forEach((item) => {
      resolveTexture(item.path, 'divine', 'card', item.title.en, item.subtitle.en, item.index, manager)
    })

    const startTime = performance.now()
    const minDurationMs = 1900
    let rafId = 0
    let finished = false

    const finishPreloader = () => {
      if (dropTriggeredRef.current) return
      dropTriggeredRef.current = true
      finished = true
      useAppStore.getState().setLoadProgress(100)
      gsap.to(camera.position, {
        x: 0,
        y: 1.7,
        z: 0,
        duration: 0.85,
        ease: 'power3.inOut',
        onComplete: () => {
          useAppStore.getState().setPhase('COVER_360')
        },
      })
    }

    const tick = (now: number) => {
      if (finished) return
      const timeRatio = Math.min(1, (now - startTime) / minDurationMs)
      const combined = Math.min(timeRatio, 0.35 + realRatio * 0.65)
      const pct = Math.min(100, Math.max(1, Math.round(combined * 100)))
      progressRef.current = combined
      useAppStore.getState().setLoadProgress(pct)

      if (combined >= 1) {
        finishPreloader()
        return
      }
      rafId = requestAnimationFrame(tick)
    }

    // Hard failsafe timer in case rAF is throttled on background tabs or slow mobile GPUs
    const failsafeTimer = window.setTimeout(() => {
      if (!finished) finishPreloader()
    }, 3200)

    camera.position.set(0, 6.2, 6.8)
    camera.lookAt(0, 0, 0)
    rafId = requestAnimationFrame(tick)

    return () => {
      finished = true
      cancelAnimationFrame(rafId)
      window.clearTimeout(failsafeTimer)
    }
  }, [camera])

  const particleGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const positions = new Float32Array(PARTICLE_COUNT * 3)
    const startPositions = new Float32Array(PARTICLE_COUNT * 3)
    const scales = new Float32Array(PARTICLE_COUNT)
    const colorMix = new Float32Array(PARTICLE_COUNT)

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const angle = (i / PARTICLE_COUNT) * Math.PI * 2 * 3
      const radius = 0.65 + (i % 9) * 0.22
      positions[i * 3] = Math.cos(angle) * radius
      positions[i * 3 + 1] = Math.sin(angle) * radius
      positions[i * 3 + 2] = ((i % 7) - 3) * 0.14

      const outerR = 6.5 + (i % 11) * 0.55
      const phi = (i * 2.39996) % (Math.PI * 2)
      startPositions[i * 3] = Math.cos(phi) * outerR
      startPositions[i * 3 + 1] = Math.sin(phi) * outerR
      startPositions[i * 3 + 2] = ((i % 5) - 2) * 1.4

      scales[i] = 0.7 + (i % 5) * 0.32
      colorMix[i] = i % 2 === 0 ? 0.0 : 1.0
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('aStartPosition', new THREE.BufferAttribute(startPositions, 3))
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1))
    geo.setAttribute('aColorMix', new THREE.BufferAttribute(colorMix, 1))
    return geo
  }, [])

  const particleMat = useMemo(() => createAstralParticleMaterial('#F6C84C', '#F58A2A', 1.15), [])

  useEffect(() => {
    return () => {
      skyMat.dispose()
      particleGeo.dispose()
      particleMat.dispose()
    }
  }, [skyMat, particleGeo, particleMat])

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const elapsed = state.clock.getElapsedTime()
    const p = progressRef.current

    particleMat.uniforms.uTime.value = elapsed
    particleMat.uniforms.uProgress.value = THREE.MathUtils.clamp(p / 0.55, 0, 1)

    if (emblemRef.current) {
      const targetRotY = state.pointer.x * 0.28 + Math.sin(elapsed * 0.6) * 0.12
      const targetRotX = -state.pointer.y * 0.22
      emblemRef.current.rotation.y = THREE.MathUtils.damp(emblemRef.current.rotation.y, targetRotY, 4.5, dt)
      emblemRef.current.rotation.x = THREE.MathUtils.damp(emblemRef.current.rotation.x, targetRotX, 4.5, dt)
      const resonanceScale = 0.78 + THREE.MathUtils.smoothstep(p, 0, 1) * 0.26
      emblemRef.current.scale.setScalar(resonanceScale)
    }

    if (glyphRingRef.current) {
      const alignAlpha = THREE.MathUtils.smoothstep(p, 0.3, 0.75)
      glyphRingRef.current.rotation.z = elapsed * 0.55
      glyphRingRef.current.rotation.x = Math.PI * 0.22
      glyphRingRef.current.scale.setScalar(0.5 + alignAlpha * 0.5)
    }

    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = -elapsed * 0.35
      outerRingRef.current.rotation.y = Math.sin(elapsed * 0.4) * 0.25
    }

    if (!dropTriggeredRef.current) {
      camera.lookAt(0, 0, 0)
    }
  })

  return (
    <group>
      {/* Bright Luminous White -> Soft Yellow -> Golden Yellow -> Warm Orange Sky Dome */}
      <mesh material={skyMat} renderOrder={-10}>
        <sphereGeometry args={[180, 32, 24]} />
      </mesh>

      <points geometry={particleGeo} material={particleMat} />

      <group ref={emblemRef}>
        {/* Golden Ankh Loop */}
        <mesh position={[0, 0.62, 0]}>
          <torusGeometry args={[0.38, 0.055, 20, 48]} />
          <meshStandardMaterial
            color="#E59B1A"
            emissive="#F5A623"
            emissiveIntensity={0.45}
            metalness={0.82}
            roughness={0.22}
          />
        </mesh>

        {/* Ankh Vertical Stem */}
        <mesh position={[0, -0.34, 0]}>
          <cylinderGeometry args={[0.048, 0.036, 1.32, 18]} />
          <meshStandardMaterial
            color="#D98B14"
            emissive="#E89A24"
            emissiveIntensity={0.35}
            metalness={0.85}
            roughness={0.22}
          />
        </mesh>

        {/* Ankh Crossbar */}
        <mesh position={[0, 0.14, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.042, 0.042, 1.05, 18]} />
          <meshStandardMaterial
            color="#F27A21"
            emissive="#F2852E"
            emissiveIntensity={0.42}
            metalness={0.75}
            roughness={0.25}
          />
        </mesh>

        {/* Stage 2: Orbiting Solar Alignment Ring */}
        <mesh ref={glyphRingRef}>
          <torusGeometry args={[1.48, 0.024, 16, 72]} />
          <meshStandardMaterial
            color="#F59331"
            emissive="#F59331"
            emissiveIntensity={0.55}
            metalness={0.65}
            roughness={0.24}
          />
        </mesh>

        {/* Outer Resonance Ring */}
        <mesh ref={outerRingRef}>
          <torusGeometry args={[1.95, 0.018, 16, 84]} />
          <meshStandardMaterial
            color="#D4AF37"
            emissive="#F6C84C"
            emissiveIntensity={0.48}
            metalness={0.7}
            roughness={0.24}
          />
        </mesh>
      </group>
    </group>
  )
}
