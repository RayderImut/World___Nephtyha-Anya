import React, { Component, Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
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
      material.uniforms.uColorPrimary.value.set(activeRealm === 'divine' ? '#F6D365' : '#00F0FF')
      material.uniforms.uColorSecondary.value.set(activeRealm === 'divine' ? '#3FE0D0' : '#FF2A85')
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

  const isDivineLook =
    phase === 'SPATIAL_TOUR' || phase === 'TRANSITION_3S'
      ? activeRealm === 'divine'
      : phase === 'DASHBOARD_PORTAL' && hoveredRealm === 'divine'

  const bgColor =
    phase === 'PRELOADER'
      ? '#05040A'
      : phase === 'COVER_360'
        ? '#090714'
        : isDivineLook
          ? '#FFF4EB'
          : '#05040A'

  const fogDensity = isDivineLook ? 0.0042 : 0.0064

  return (
    <>
      <color attach="background" args={[bgColor]} />
      <fogExp2 attach="fog" args={[bgColor, fogDensity]} />

      {isDivineLook ? (
        <>
          <ambientLight intensity={0.92} color="#FFF8F0" />
          <hemisphereLight args={['#FFF4EB', '#FAD6C8', 1.1]} />
          <directionalLight position={[-18, 28, 16]} intensity={2.1} color="#FFE8C2" />
          <directionalLight position={[16, 12, -14]} intensity={0.95} color="#3FE0D0" />
        </>
      ) : (
        <>
          <ambientLight intensity={0.42} color="#C8B8E8" />
          <hemisphereLight args={['#7B2CBF', '#05040A', 0.55]} />
          {/* High-contrast Dual Rim Lighting: Cyan Left, Rose Right */}
          <directionalLight position={[-20, 14, 10]} intensity={1.75} color="#00F0FF" />
          <directionalLight position={[20, 12, -10]} intensity={1.65} color="#FF2A85" />
          <directionalLight position={[0, 22, 16]} intensity={0.75} color="#F4F0FA" />
        </>
      )}

      <Sparkles
        count={isDivineLook ? 85 : 110}
        scale={[46, 26, 46]}
        size={isDivineLook ? 2.4 : 2.1}
        speed={0.35}
        opacity={0.55}
        color={isDivineLook ? '#F6D365' : '#00F0FF'}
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
        isTwilightTour ? 0.00075 + loopPortalIntensity * 0.0018 : 0.0001,
        isTwilightTour ? 0.00045 + loopPortalIntensity * 0.001 : 0.0001
      ),
    [isTwilightTour, loopPortalIntensity]
  )

  return (
    <SafeBoundary>
      <EffectComposer multisampling={0}>
        <Bloom
          luminanceThreshold={isTwilightTour ? 0.72 : 0.88}
          mipmapBlur
          intensity={isTwilightTour ? 0.42 : 0.28}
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

  const isDivineBg =
    phase === 'SPATIAL_TOUR' || phase === 'TRANSITION_3S'
      ? activeRealm === 'divine'
      : phase === 'DASHBOARD_PORTAL' && hoveredRealm === 'divine'

  return (
    <div
      className="fixed inset-0 z-0 h-full w-full transition-colors duration-700"
      style={{
        background: isDivineBg
          ? 'radial-gradient(ellipse at 50% 20%, #FFF4EB 0%, #FAD6C8 55%, #FCE7B2 100%)'
          : 'radial-gradient(ellipse at 50% 25%, #0E0A1A 0%, #05040A 72%, #030206 100%)',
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
          camera={{ position: [0, 1.7, 0], fov: 52, near: 0.1, far: 800 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.04,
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
