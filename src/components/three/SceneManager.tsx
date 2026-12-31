import React, { Component, Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Sparkles, Stars } from '@react-three/drei'
import { Bloom, ChromaticAberration, EffectComposer } from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import * as THREE from 'three'
import { createRealmMorphMaterial } from '../../shaders/RealmMorphShader'
import { useAppStore } from '../../store/useAppStore'
import { CameraRig } from './CameraRig'
import { Cover360Scene } from './Cover360Scene'
import { DashboardPortal3D } from './DashboardPortal3D'
import { Preloader3D } from './Preloader3D'
import { WorldArchitecture } from './WorldArchitecture'
import { Pos00Welcome } from './stations/Pos00Welcome'
import { Pos01Sanctuary } from './stations/Pos01Sanctuary'
import { Pos02ObeliskCostumes } from './stations/Pos02ObeliskCostumes'
import { Pos03MediaVortex } from './stations/Pos03MediaVortex'
import { Pos04ReflectiveChamber } from './stations/Pos04ReflectiveChamber'
import { Pos05Sundial } from './stations/Pos05Sundial'
import { Pos06ArchiveNexus } from './stations/Pos06ArchiveNexus'
import { Pos07OfferingAltar } from './stations/Pos07OfferingAltar'
import { Pos08CinemaSanctuary } from './stations/Pos08CinemaSanctuary'

interface BoundaryState {
  hasError: boolean
}

class SafeBoundary extends Component<{ children: React.ReactNode; fallback?: React.ReactNode }, BoundaryState> {
  constructor(props: { children: React.ReactNode; fallback?: React.ReactNode }) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) return this.props.fallback ?? null
    return this.props.children
  }
}

const SKY_DOME_VERTEX = /* glsl */ `
  varying vec3 vLocalDir;
  void main() {
    vLocalDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/**
 * Inside Mode Divine Sky Dome (Warm Yellowish-White / Kuning Keputihan with ultra-thin whisper of pale blue at zenith):
 * - Keeps the signature warm cream-gold Divine world atmosphere without strong blue tint.
 * - Controlled smoothly by `uBrightness` so users can dim or brighten the background to taste.
 */
const DIVINE_SKY_FRAGMENT = /* glsl */ `
  uniform float uBrightness;
  varying vec3 vLocalDir;
  void main() {
    float y = clamp(vLocalDir.y, -1.0, 1.0);

    vec3 lowApricot     = vec3(0.89, 0.73, 0.52);
    vec3 horizonGold    = vec3(0.94, 0.85, 0.65);
    vec3 warmCreamWhite = vec3(0.96, 0.93, 0.83);
    vec3 paleIvory      = vec3(0.96, 0.94, 0.88);
    vec3 whisperBlue    = vec3(0.89, 0.92, 0.96);

    vec3 col = lowApricot;
    col = mix(col, horizonGold, smoothstep(-0.32, -0.02, y));
    col = mix(col, warmCreamWhite, smoothstep(-0.02, 0.24, y));
    col = mix(col, paleIvory, smoothstep(0.24, 0.56, y));
    col = mix(col, whisperBlue, smoothstep(0.52, 0.94, y) * 0.52);

    gl_FragColor = vec4(col * uBrightness, 1.0);
  }
`

/**
 * Dashboard Mode Divine Sky Dome (Soft Anti-Glare Light Blue Overhead Sky):
 * - Used exclusively on the Dashboard when hovering/locking Mode Divine so the upper sky is calm soft sky-blue instead of glaring white.
 */
const DASHBOARD_DIVINE_SKY_FRAGMENT = /* glsl */ `
  uniform float uBrightness;
  varying vec3 vLocalDir;
  void main() {
    float y = clamp(vLocalDir.y, -1.0, 1.0);

    vec3 warmCreamBase = vec3(0.94, 0.89, 0.76);
    vec3 horizonMist   = vec3(0.92, 0.94, 0.97);
    vec3 softLightBlue = vec3(0.66, 0.82, 0.96);
    vec3 calmSkyBlue   = vec3(0.50, 0.72, 0.93);

    vec3 col = warmCreamBase;
    col = mix(col, horizonMist, smoothstep(-0.18, 0.04, y));
    col = mix(col, softLightBlue, smoothstep(0.02, 0.28, y));
    col = mix(col, calmSkyBlue, smoothstep(0.28, 0.74, y));

    gl_FragColor = vec4(col * uBrightness, 1.0);
  }
`

/**
 * Mode Twilight Sky Dome ("Bright Moonlit Night" / Gelapnya Cerah):
 * - Upper sky : Faint luminous night blue (#243D67 -> #35568A)
 * - Mid band  : Luminous moonlit silver-grey & half-white mist (#6E7B96 -> #A6B2C8)
 * - Lower base: Rich obsidian slate (#161926 -> #23283B) — never pitch black!
 */
const TWILIGHT_SKY_FRAGMENT = /* glsl */ `
  uniform float uBrightness;
  varying vec3 vLocalDir;
  void main() {
    float y = clamp(vLocalDir.y, -1.0, 1.0);

    vec3 obsidianBase = vec3(0.09, 0.10, 0.16);
    vec3 slateShadow = vec3(0.18, 0.21, 0.30);
    vec3 moonlitSilver = vec3(0.58, 0.63, 0.73);
    vec3 mistyHalfWhite = vec3(0.72, 0.77, 0.86);
    vec3 nightFaintBlue = vec3(0.16, 0.27, 0.45);

    vec3 col = obsidianBase;
    col = mix(col, slateShadow, smoothstep(-0.42, -0.08, y));
    col = mix(col, moonlitSilver, smoothstep(-0.08, 0.08, y));
    col = mix(col, mistyHalfWhite, smoothstep(0.06, 0.18, y) * (1.0 - smoothstep(0.18, 0.36, y)));
    col = mix(col, nightFaintBlue, smoothstep(0.20, 0.68, y));

    gl_FragColor = vec4(col * uBrightness, 1.0);
  }
`

function DashboardDivineSkyDome() {
  const { camera } = useThree()
  const meshRef = useRef<THREE.Mesh>(null)
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uBrightness: { value: 0.92 } },
        vertexShader: SKY_DOME_VERTEX,
        fragmentShader: DASHBOARD_DIVINE_SKY_FRAGMENT,
        side: THREE.BackSide,
        depthWrite: false,
        toneMapped: false,
      }),
    []
  )

  useEffect(() => {
    return () => mat.dispose()
  }, [mat])

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const targetB = Math.max(0.5, Math.min(1.25, useAppStore.getState().skyBrightness))
    mat.uniforms.uBrightness.value = THREE.MathUtils.damp(
      mat.uniforms.uBrightness.value,
      targetB,
      8,
      dt
    )
    if (meshRef.current) {
      meshRef.current.position.copy(camera.position)
    }
  })

  return (
    <mesh ref={meshRef} material={mat} frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[460, 32, 24]} />
    </mesh>
  )
}

function RealmSkyRig({ mode }: { mode: 'divine' | 'twilight' }) {
  const { camera } = useThree()
  const rootRef = useRef<THREE.Group>(null)
  const cloudsRef = useRef<THREE.Group>(null)

  const divineMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uBrightness: { value: 0.86 } },
        vertexShader: SKY_DOME_VERTEX,
        fragmentShader: DIVINE_SKY_FRAGMENT,
        side: THREE.BackSide,
        depthWrite: false,
        toneMapped: false,
      }),
    []
  )

  const twilightMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uBrightness: { value: 0.92 } },
        vertexShader: SKY_DOME_VERTEX,
        fragmentShader: TWILIGHT_SKY_FRAGMENT,
        side: THREE.BackSide,
        depthWrite: false,
        toneMapped: false,
      }),
    []
  )

  useEffect(() => {
    return () => {
      divineMat.dispose()
      twilightMat.dispose()
    }
  }, [divineMat, twilightMat])

  // Overhead drifting clouds (visible in Twilight's faint-blue upper sky & Divine's morning sky)
  const overheadClouds = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const angle = (i / 12) * Math.PI * 2
        const dist = 54 + (i % 3) * 16
        return {
          x: Math.sin(angle) * dist,
          z: -Math.cos(angle) * dist,
          y: 18 + (i % 4) * 4.5,
          rotY: -angle,
          scale: 1.3 + (i % 3) * 0.4,
        }
      }),
    []
  )

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const targetB = Math.max(0.5, Math.min(1.25, useAppStore.getState().skyBrightness))
    divineMat.uniforms.uBrightness.value = THREE.MathUtils.damp(
      divineMat.uniforms.uBrightness.value,
      targetB,
      8,
      dt
    )
    twilightMat.uniforms.uBrightness.value = THREE.MathUtils.damp(
      twilightMat.uniforms.uBrightness.value,
      targetB,
      8,
      dt
    )
    if (rootRef.current) {
      rootRef.current.position.copy(camera.position)
    }
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += dt * 0.014
    }
  })

  const isDivine = mode === 'divine'

  return (
    <group ref={rootRef}>
      <mesh
        material={isDivine ? divineMat : twilightMat}
        frustumCulled={false}
        renderOrder={-10}
      >
        <sphereGeometry args={[460, 32, 24]} />
      </mesh>

      {/* Rich 3D Starfield across the luminous Twilight Night World */}
      {!isDivine && (
        <Stars
          radius={190}
          depth={95}
          count={2600}
          factor={5.2}
          saturation={0.25}
          fade
          speed={0.65}
        />
      )}

      {/* Drifting Overhead Sky Clouds */}
      <group ref={cloudsRef}>
        {overheadClouds.map((c, idx) => (
          <group
            key={idx}
            position={[c.x, c.y, c.z]}
            rotation={[0, c.rotY, 0]}
            scale={c.scale}
          >
            <mesh scale={[4.2, 1.1, 1.9]}>
              <sphereGeometry args={[1, 14, 10]} />
              <meshBasicMaterial
                color={isDivine ? '#FFFDF6' : '#CBD6EA'}
                transparent
                opacity={isDivine ? 0.52 : 0.34}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[-2.2, -0.25, 0.2]} scale={[2.6, 0.85, 1.5]}>
              <sphereGeometry args={[1, 12, 10]} />
              <meshBasicMaterial
                color={isDivine ? '#FFF7E2' : '#9FB2D4'}
                transparent
                opacity={isDivine ? 0.46 : 0.28}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[2.3, -0.2, -0.15]} scale={[2.7, 0.9, 1.5]}>
              <sphereGeometry args={[1, 12, 10]} />
              <meshBasicMaterial
                color={isDivine ? '#FFF7E2' : '#9FB2D4'}
                transparent
                opacity={isDivine ? 0.46 : 0.28}
                depthWrite={false}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

/**
 * World-Anchored Celestial Sky FX (Fixed in 3D World Space — NEVER glued to screen/camera!):
 * - Divine  : Faint, delicate rain of 320 falling stars high across the entire world sky.
 * - Twilight: Tasteful, sparse 14 high-altitude diagonal falling meteors across the world sky.
 */
function WorldSkyCelestialFX({ mode }: { mode: 'divine' | 'twilight' }) {
  const isDivine = mode === 'divine'

  // 1. Faint Divine Starlight Rain (single GPU Points draw call across world footprint)
  const starCount = 320
  const starPointsRef = useRef<THREE.Points>(null)
  const { starPositions, starSpeeds } = useMemo(() => {
    const pos = new Float32Array(starCount * 3)
    const spd = new Float32Array(starCount)
    for (let i = 0; i < starCount; i++) {
      // Spread across the entire 8-station 3D world footprint (x: -200..160, z: -640..80, y: 15..205)
      const h1 = ((i * 73.13) % 1 + 1) % 1
      const h2 = ((i * 37.91) % 1 + 1) % 1
      const h3 = ((i * 19.47) % 1 + 1) % 1
      pos[i * 3] = -200 + h1 * 360
      pos[i * 3 + 1] = 15 + h2 * 190
      pos[i * 3 + 2] = -640 + h3 * 720
      spd[i] = 4.2 + (i % 5) * 1.4
    }
    return { starPositions: pos, starSpeeds: spd }
  }, [])

  // 2. Tasteful, Sparse Twilight High-Sky Meteors (14 meteors anchored to world sky)
  const meteorRefs = useRef<Array<THREE.Group | null>>([])
  const meteors = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        startX: -160 + ((i * 53) % 300),
        startY: 75 + (i % 5) * 26,
        startZ: -600 + ((i * 97) % 640),
        speed: 0.26 + (i % 4) * 0.08,
        phase: (i * 0.41) % 1,
        length: 7.5 + (i % 3) * 3.0,
        color: i % 3 === 0 ? '#FF6EB4' : i % 2 === 0 ? '#7CEEFF' : '#EAF2FF',
      })),
    []
  )

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)

    if (isDivine && starPointsRef.current) {
      const attr = starPointsRef.current.geometry.getAttribute('position') as THREE.BufferAttribute
      const arr = attr.array as Float32Array
      for (let i = 0; i < starCount; i++) {
        let y = arr[i * 3 + 1] - starSpeeds[i] * dt
        if (y < 10) y = 205
        arr[i * 3 + 1] = y
      }
      attr.needsUpdate = true
    }

    if (!isDivine) {
      const t = state.clock.getElapsedTime()
      for (let i = 0; i < meteors.length; i++) {
        const grp = meteorRefs.current[i]
        if (!grp) continue
        const m = meteors[i]
        const cycle = (t * m.speed + m.phase) % 1.65
        if (cycle > 1.0) {
          grp.visible = false
          continue
        }
        grp.visible = true
        const travel = cycle * 72
        grp.position.set(m.startX - travel * 0.85, m.startY - travel * 0.48, m.startZ)
        const fadeScale = Math.sin(cycle * Math.PI)
        grp.scale.set(1, Math.max(0.12, fadeScale), 1)
      }
    }
  })

  if (isDivine) {
    return (
      <points ref={starPointsRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#FFF7D6"
          size={0.95}
          transparent
          opacity={0.4}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    )
  }

  return (
    <group>
      {meteors.map((m, idx) => (
        <group
          key={`world-meteor-${idx}`}
          ref={(el) => {
            meteorRefs.current[idx] = el
          }}
          rotation={[0, 0, -Math.PI * 0.32]}
        >
          <mesh position={[0, -m.length * 0.5, 0]}>
            <sphereGeometry args={[0.24, 6, 6]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={0.75} depthWrite={false} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.02, 0.16, m.length, 6]} />
            <meshBasicMaterial
              color={m.color}
              transparent
              opacity={0.55}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function RealmMorphQuad() {
  const active = useAppStore((s) => s.realmMorphActive)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const setRealmMorphState = useAppStore((s) => s.setRealmMorphState)
  const progressRef = useRef(0)

  const material = useMemo(() => createRealmMorphMaterial(), [])
  useEffect(() => () => material.dispose(), [material])

  useEffect(() => {
    if (active) {
      progressRef.current = 0
      material.uniforms.uColorPrimary.value.set(activeRealm === 'divine' ? '#F0C45A' : '#A6B2C8')
      material.uniforms.uColorSecondary.value.set(activeRealm === 'divine' ? '#ECA86B' : '#00F0FF')
    }
  }, [active, activeRealm, material])

  useFrame((_, rawDelta) => {
    if (!active) return
    const dt = Math.min(rawDelta, 0.05)
    progressRef.current += dt / 1.15
    if (progressRef.current >= 1) {
      progressRef.current = 1
      material.uniforms.uProgress.value = 1
      setRealmMorphState(false, 0)
    } else {
      material.uniforms.uProgress.value = progressRef.current
    }
  })

  if (!active) return null
  return (
    <mesh frustumCulled={false} renderOrder={999} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  )
}

function AtmosphericRig() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const hoveredRealm = useAppStore((s) => s.hoveredDashboardRealm)
  const skyBrightness = useAppStore((s) => s.skyBrightness)

  const isPreloader = phase === 'PRELOADER'
  const isCoverSunlit = phase === 'COVER_360'
  const isDivineTour =
    (phase === 'SPATIAL_TOUR' || phase === 'TRANSITION_3S') && activeRealm === 'divine'
  const isDivineDashboard = phase === 'DASHBOARD_PORTAL' && hoveredRealm === 'divine'
  const isDivineLook = isPreloader || isCoverSunlit || isDivineTour || isDivineDashboard

  const bgColor = isPreloader
    ? '#FFF4CC'
    : isCoverSunlit
      ? '#F4D894'
      : isDivineDashboard
        ? '#E6F1FC'
        : isDivineTour
          ? '#F5DFB5'
          : phase === 'DASHBOARD_PORTAL'
            ? '#0B0E1A'
            : '#252B3F'

  const fogColor = isPreloader
    ? '#FFE299'
    : isCoverSunlit
      ? '#F2CE82'
      : isDivineDashboard
        ? '#EBF4FC'
        : isDivineTour
          ? '#F4DCAC'
          : phase === 'DASHBOARD_PORTAL'
            ? '#101426'
            : '#353F59'
  const fogDensity = isPreloader || isCoverSunlit ? 0.0018 : isDivineLook ? 0.0022 : 0.0024

  return (
    <>
      <color attach="background" args={[bgColor]} />
      <fogExp2 attach="fog" args={[fogColor, fogDensity]} />

      {isDivineDashboard && <DashboardDivineSkyDome />}

      {phase !== 'PRELOADER' && phase !== 'COVER_360' && phase !== 'DASHBOARD_PORTAL' && (
        <>
          <RealmSkyRig mode={isDivineLook ? 'divine' : 'twilight'} />
          <WorldSkyCelestialFX mode={isDivineLook ? 'divine' : 'twilight'} />
        </>
      )}

      {isCoverSunlit ? (
        <>
          <ambientLight intensity={0.86} color="#FFF8E6" />
          <hemisphereLight args={['#B6D6F5', '#ECA86B', 0.95]} />
          <directionalLight position={[18, 34, -24]} intensity={1.85} color="#FFD97D" />
          <directionalLight position={[-16, 16, 12]} intensity={0.65} color="#FFE5B4" />
        </>
      ) : isDivineLook ? (
        <>
          <ambientLight intensity={0.68 * skyBrightness} color="#FFF5E4" />
          <hemisphereLight args={['#A8CEF2', '#EAA86B', 0.86 * skyBrightness]} />
          <directionalLight position={[-18, 28, 16]} intensity={1.48 * skyBrightness} color="#FFD884" />
          <directionalLight position={[16, 12, -14]} intensity={0.7 * skyBrightness} color="#3FE0D0" />
        </>
      ) : (
        <>
          {/* Bright Moonlit Night Rig ("Gelapnya Cerah"): Silver-Blue Moonlight + Obsidian Contrast */}
          <ambientLight intensity={0.78 * skyBrightness} color="#DCE6F7" />
          <hemisphereLight args={['#7597C9', '#1E2233', 0.92 * skyBrightness]} />
          <directionalLight position={[-20, 18, 12]} intensity={1.55 * skyBrightness} color="#7CEEFF" />
          <directionalLight position={[20, 14, -10]} intensity={1.35 * skyBrightness} color="#FF5C9E" />
          <directionalLight position={[0, 26, 18]} intensity={1.05 * skyBrightness} color="#EEF3FC" />
        </>
      )}

      <Sparkles
        count={isCoverSunlit ? 90 : isDivineLook ? 80 : 140}
        scale={[52, 28, 52]}
        size={isCoverSunlit ? 2.4 : isDivineLook ? 2.2 : 2.5}
        speed={0.35}
        opacity={isDivineLook ? 0.58 : 0.72}
        color={isDivineLook ? '#F2C14E' : '#E2ECFF'}
      />
    </>
  )
}

function PostFX() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const loopPortalIntensity = useAppStore((s) => s.loopPortalIntensity)

  const isTwilightTour = (phase === 'SPATIAL_TOUR' || phase === 'TRANSITION_3S') && activeRealm === 'twilight'
  const offset = useMemo(
    () =>
      new THREE.Vector2(
        isTwilightTour ? 0.00055 + loopPortalIntensity * 0.0016 : 0.00005,
        isTwilightTour ? 0.00035 + loopPortalIntensity * 0.0009 : 0.00005
      ),
    [isTwilightTour, loopPortalIntensity]
  )

  const isInsidePos04 = useAppStore((s) => s.isInsidePos04)

  if (phase === 'PRELOADER' || phase === 'COVER_360' || isInsidePos04) {
    return null
  }

  return (
    <SafeBoundary>
      <EffectComposer multisampling={0}>
        <Bloom
          luminanceThreshold={isTwilightTour ? 0.78 : 0.96}
          mipmapBlur
          intensity={isTwilightTour ? 0.34 : 0.14}
        />
        <ChromaticAberration
          blendFunction={BlendFunction.NORMAL}
          offset={offset}
          radialModulation={false}
          modulationOffset={0.15}
        />
      </EffectComposer>
    </SafeBoundary>
  )
}

export function SceneManager() {
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const hoveredRealm = useAppStore((s) => s.hoveredDashboardRealm)

  const isCoverSunlit = phase === 'COVER_360'
  const isDivineBg =
    phase === 'SPATIAL_TOUR' || phase === 'TRANSITION_3S'
      ? activeRealm === 'divine'
      : phase === 'DASHBOARD_PORTAL' && hoveredRealm === 'divine'

  const cssBackground = isCoverSunlit
    ? 'linear-gradient(180deg, #A9CFF2 0%, #F7EFE0 32%, #F2CA65 68%, #ECA86B 100%)'
    : isDivineBg
      ? 'linear-gradient(180deg, #9EC6EE 0%, #F6EFE2 34%, #F0C45A 68%, #E8A264 100%)'
      : 'linear-gradient(180deg, #27426E 0%, #8E9BB4 44%, #2B3147 74%, #151824 100%)'

  return (
    <div
      className="fixed inset-0 z-0 h-full w-full transition-colors duration-700"
      style={{
        background: cssBackground,
      }}
    >
      <SafeBoundary
        fallback={
          <div className="flex h-full w-full items-center justify-center px-6 text-center">
            <div className="max-w-md space-y-3">
              <p className="borderless-eyebrow">WebGL Context Fallback</p>
              <h2 className="borderless-heading text-2xl">Nephthya Anya — Dual-Realm World</h2>
              <p className="borderless-body text-sm">
                Hardware-accelerated WebGL is unavailable in this browser context. Navigation HUD remains accessible.
              </p>
            </div>
          </div>
        }
      >
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 1.7, 0], fov: 52, near: 0.1, far: 900 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: isDivineBg || isCoverSunlit ? 0.96 : 1.06,
          }}
        >
          <AtmosphericRig />

          <Suspense fallback={null}>
            {phase === 'PRELOADER' && <Preloader3D />}
            {phase === 'COVER_360' && <Cover360Scene />}
            {(phase === 'DASHBOARD_PORTAL' || phase === 'TRANSITION_3S') && <DashboardPortal3D />}

            {phase === 'SPATIAL_TOUR' && (
              <>
                <CameraRig />
                <WorldArchitecture />
                <Pos00Welcome />
                <Pos01Sanctuary />
                <Pos02ObeliskCostumes />
                <Pos03MediaVortex />
                <Pos04ReflectiveChamber />
                <Pos05Sundial />
                <Pos06ArchiveNexus />
                <Pos07OfferingAltar />
                <Pos08CinemaSanctuary />
              </>
            )}

            <RealmMorphQuad />
            <PostFX />
          </Suspense>
        </Canvas>
      </SafeBoundary>
    </div>
  )
}
