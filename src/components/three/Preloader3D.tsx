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
 * Soothing, non-glaring evolving preloader sky:
 * Transitions smoothly over time between:
 *  - Phase A (uNightMix = 0): Soft milky white & pastel sky-blue with gentle stars
 *  - Phase B (uNightMix = 1): Calm soft twilight blue & deep velvet midnight black with falling meteors
 */
const PRELOADER_SKY_FRAGMENT = /* glsl */ `
  uniform float uNightMix;
  varying vec3 vLocalDir;

  void main() {
    float y = clamp(vLocalDir.y, -1.0, 1.0);

    // Phase A: Soothing soft white & pastel sky blue (non-glaring)
    vec3 dayHorizon = vec3(0.64, 0.80, 0.96);
    vec3 dayMid     = vec3(0.79, 0.89, 0.98);
    vec3 dayZenith  = vec3(0.92, 0.95, 0.99);

    vec3 dayCol = dayHorizon;
    dayCol = mix(dayCol, dayMid, smoothstep(-0.35, 0.18, y));
    dayCol = mix(dayCol, dayZenith, smoothstep(0.18, 0.78, y));

    // Phase B: Calm soft twilight blue & deep soothing midnight black
    vec3 nightHorizon = vec3(0.20, 0.34, 0.54);
    vec3 nightMid     = vec3(0.10, 0.17, 0.31);
    vec3 nightZenith  = vec3(0.04, 0.06, 0.12);

    vec3 nightCol = nightHorizon;
    nightCol = mix(nightCol, nightMid, smoothstep(-0.35, 0.18, y));
    nightCol = mix(nightCol, nightZenith, smoothstep(0.18, 0.78, y));

    vec3 col = mix(dayCol, nightCol, clamp(uNightMix, 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
  }
`

/**
 * Gentle drifting pastel stars visible across the soft white-blue & twilight-black preloader sky.
 */
function PreloaderSoftStars({ nightMixRef }: { nightMixRef: React.MutableRefObject<number> }) {
  const matRef = useRef<THREE.PointsMaterial>(null)
  const pointsRef = useRef<THREE.Points>(null)

  const starGeo = useMemo(() => {
    const count = 180
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const theta = ((i * 2.39996) % (Math.PI * 2))
      const radius = 14 + (i % 10) * 3.8
      positions[i * 3] = Math.cos(theta) * radius
      positions[i * 3 + 1] = -8 + ((i * 7.3) % 28)
      positions[i * 3 + 2] = Math.sin(theta) * radius - 8
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return geo
  }, [])

  useEffect(() => () => starGeo.dispose(), [starGeo])

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    if (pointsRef.current) {
      pointsRef.current.rotation.y += dt * 0.04
    }
    if (matRef.current) {
      const twinkle = 0.7 + Math.sin(state.clock.getElapsedTime() * 2.2) * 0.15
      matRef.current.opacity = THREE.MathUtils.lerp(0.65, 0.92, nightMixRef.current) * twinkle
    }
  })

  return (
    <points ref={pointsRef} geometry={starGeo}>
      <pointsMaterial
        ref={matRef}
        color="#E6F4FF"
        size={0.28}
        sizeAttenuation
        transparent
        opacity={0.75}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

/**
 * Soft, soothing falling meteors that glide smoothly across the sky as the preloader
 * transitions into the calm blue-black twilight palette.
 */
function PreloaderGentleMeteors({ nightMixRef }: { nightMixRef: React.MutableRefObject<number> }) {
  const meteorRefs = useRef<Array<THREE.Group | null>>([])
  const matRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([])

  const meteors = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        startX: -22 + ((i * 8.3) % 44),
        startY: 9.5 + (i % 6) * 2.8,
        z: -13 - (i % 6) * 4.2,
        speed: 0.45 + (i % 5) * 0.14,
        phase: (i * 0.19) % 1,
        length: 2.5 + (i % 4) * 0.85,
        color: i % 3 === 0 ? '#A5DCFF' : i % 2 === 0 ? '#C9EAFF' : '#EBF6FF',
      })),
    []
  )

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    const visibilityAlpha = THREE.MathUtils.smoothstep(nightMixRef.current, 0.22, 0.85)
    for (let i = 0; i < meteors.length; i++) {
      const grp = meteorRefs.current[i]
      const mat = matRefs.current[i]
      if (!grp) continue
      if (visibilityAlpha <= 0.02) {
        grp.visible = false
        continue
      }
      const m = meteors[i]
      const cycle = (t * m.speed + m.phase) % 1.25
      if (cycle > 1.0) {
        grp.visible = false
        continue
      }
      grp.visible = true
      const travel = cycle * 22
      grp.position.set(m.startX - travel * 0.78, m.startY - travel * 0.56, m.z)
      const fadeScale = Math.sin(cycle * Math.PI)
      grp.scale.set(1, Math.max(0.15, fadeScale), 1)
      if (mat) {
        mat.opacity = 0.72 * fadeScale * visibilityAlpha
      }
    }
  })

  return (
    <group>
      {meteors.map((m, idx) => (
        <group
          key={`pre-meteor-${idx}`}
          ref={(el) => {
            meteorRefs.current[idx] = el
          }}
          visible={false}
          rotation={[0, 0, -Math.PI * 0.31]}
        >
          <mesh position={[0, -m.length * 0.5, 0]}>
            <sphereGeometry args={[0.08, 8, 8]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={0.85} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.008, 0.055, m.length, 6]} />
            <meshBasicMaterial
              ref={(el) => {
                matRefs.current[idx] = el
              }}
              color={m.color}
              transparent
              opacity={0.0}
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
 * Phase 0: Preloader — Soothing Evolving Celestial Sky
 * - Smoothly transitions from soft white & pastel sky-blue with stars
 *   to calm soft blue & midnight black with gentle falling meteors (never glaring).
 * - Preloads Cover + 20 Gallery360 textures (NEVER Pos 04's 100+ images).
 */
export function Preloader3D() {
  const { camera } = useThree()
  const emblemRef = useRef<THREE.Group>(null)
  const glyphRingRef = useRef<THREE.Mesh>(null)
  const outerRingRef = useRef<THREE.Mesh>(null)
  const progressRef = useRef(0)
  const nightMixRef = useRef(0)
  const dropTriggeredRef = useRef(false)

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uNightMix: { value: 0 },
        },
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
    const minDurationMs = 2400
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
    }, 3800)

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

  const particleMat = useMemo(() => createAstralParticleMaterial('#A5D8FF', '#E2F1FF', 1.05), [])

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

    // Smoothly evolve sky from soft white-blue (0) to soft blue-black (1)
    const targetNightMix = THREE.MathUtils.smoothstep(p, 0.28, 0.78)
    nightMixRef.current = THREE.MathUtils.damp(nightMixRef.current, targetNightMix, 3.2, dt)
    skyMat.uniforms.uNightMix.value = nightMixRef.current

    particleMat.uniforms.uTime.value = elapsed
    particleMat.uniforms.uProgress.value = THREE.MathUtils.clamp(p / 0.55, 0, 1)

    if (emblemRef.current) {
      const targetRotY = state.pointer.x * 1.15
      const targetRotX = -state.pointer.y * 0.95
      emblemRef.current.rotation.y = THREE.MathUtils.damp(emblemRef.current.rotation.y, targetRotY, 12, dt)
      emblemRef.current.rotation.x = THREE.MathUtils.damp(emblemRef.current.rotation.x, targetRotX, 12, dt)
      const resonanceScale = 0.78 + THREE.MathUtils.smoothstep(p, 0, 1) * 0.26
      emblemRef.current.scale.setScalar(resonanceScale)
    }

    if (glyphRingRef.current) {
      const alignAlpha = THREE.MathUtils.smoothstep(p, 0.2, 0.75)
      glyphRingRef.current.rotation.z = elapsed * 4.4
      glyphRingRef.current.rotation.x = THREE.MathUtils.damp(
        glyphRingRef.current.rotation.x,
        Math.PI * 0.18 - state.pointer.y * 0.85,
        14,
        dt
      )
      glyphRingRef.current.rotation.y = THREE.MathUtils.damp(
        glyphRingRef.current.rotation.y,
        state.pointer.x * 0.95,
        14,
        dt
      )
      glyphRingRef.current.scale.setScalar(0.55 + alignAlpha * 0.45)
    }

    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = -elapsed * 3.6
      outerRingRef.current.rotation.y = THREE.MathUtils.damp(
        outerRingRef.current.rotation.y,
        state.pointer.x * 1.25,
        14,
        dt
      )
      outerRingRef.current.rotation.x = THREE.MathUtils.damp(
        outerRingRef.current.rotation.x,
        -state.pointer.y * 1.05,
        14,
        dt
      )
    }

    if (!dropTriggeredRef.current) {
      camera.lookAt(0, 0, 0)
    }
  })

  return (
    <group>
      {/* Soothing Evolving Sky Dome: Soft White-Blue -> Soft Blue-Black */}
      <mesh material={skyMat} renderOrder={-10}>
        <sphereGeometry args={[180, 32, 24]} />
      </mesh>

      {/* Soft Twinkling Stars (Phase A -> B) */}
      <PreloaderSoftStars nightMixRef={nightMixRef} />

      {/* Gentle Falling Meteors (Phase B: Soft Blue & Midnight Black) */}
      <PreloaderGentleMeteors nightMixRef={nightMixRef} />

      <points geometry={particleGeo} material={particleMat} />

      <group ref={emblemRef}>
        {/* Golden Ankh Loop */}
        <mesh position={[0, 0.62, 0]}>
          <torusGeometry args={[0.38, 0.055, 20, 48]} />
          <meshStandardMaterial
            color="#E5B95C"
            emissive="#8EC5FC"
            emissiveIntensity={0.32}
            metalness={0.78}
            roughness={0.24}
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
