import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import * as THREE from 'three'
import { useAppStore } from '../../store/useAppStore'
import {
  getPos04InteriorCameraAnchor,
  getStationCameraAnchor,
  sampleCameraState,
} from '../../utils/CameraPaths'

gsap.registerPlugin(ScrollTrigger)

/**
 * Dual-Curve CameraRig (Active during SPATIAL_TOUR):
 * - Drives smooth inertial scroll via Lenis + GSAP ScrollTrigger over `#spatial-scroll-spacer`.
 * - Maps scroll progress [0..1) cleanly onto either `divineCameraCurve` or `twilightCameraCurve`.
 * - Preserves exact progress `t` when FloatingEclipseSwitch swaps realms mid-tour.
 * - Locks Lenis (`lenis.stop()`) and runs cinematic GSAP forward/backward transitions
 *   when entering or exiting Pos 04 Reflective Chamber (`isInsidePos04`).
 * - Supports seamless infinite loop across Pos 07 -> Pos 00 without page reload.
 */
export function CameraRig() {
  const { camera, size } = useThree()
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const isInsidePos04 = useAppStore((s) => s.isInsidePos04)
  const jumpRequest = useAppStore((s) => s.jumpRequest)
  const activeVideo = useAppStore((s) => s.activeVideo)
  const lightboxItem = useAppStore((s) => s.lightboxItem)
  const setScrollTelemetry = useAppStore((s) => s.setScrollTelemetry)
  const setPos04ChamberBlend = useAppStore((s) => s.setPos04ChamberBlend)

  const lenisRef = useRef<Lenis | null>(null)
  const rawProgressRef = useRef(0)
  const smoothProgressRef = useRef(0)
  const chamberBlendRef = useRef({ value: 0 })
  const prevRealmRef = useRef(activeRealm)
  const snapNextFrameRef = useRef(false)

  const desiredPosRef = useRef(new THREE.Vector3())
  const desiredQuatRef = useRef(new THREE.Quaternion())
  const offsetQuatRef = useRef(new THREE.Quaternion())
  const scratchEulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'))

  // Responsive FOV for mobile/tablet portrait screens
  useEffect(() => {
    const persp = camera as THREE.PerspectiveCamera
    if (!persp.isPerspectiveCamera) return
    const aspect = size.width / Math.max(size.height, 1)
    const targetFov = aspect >= 1.1 ? 52 : THREE.MathUtils.clamp(52 + (1.1 - aspect) * 26, 52, 70)
    if (Math.abs(persp.fov - targetFov) > 0.25) {
      persp.fov = targetFov
      persp.updateProjectionMatrix()
    }
  }, [camera, size.width, size.height])

  // Initialize Lenis + GSAP ScrollTrigger during SPATIAL_TOUR
  useEffect(() => {
    if (phase !== 'SPATIAL_TOUR') return

    window.scrollTo(0, 0)
    rawProgressRef.current = 0
    smoothProgressRef.current = 0

    const lenis = new Lenis({
      duration: 1.35,
      smoothWheel: true,
      infinite: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.4,
    })
    lenisRef.current = lenis

    const updateLenis = (time: number) => {
      lenis.raf(time * 1000)
    }

    lenis.on('scroll', ({ progress }: { progress: number }) => {
      if (useAppStore.getState().isInsidePos04) return
      rawProgressRef.current = ((progress % 1) + 1) % 1
      ScrollTrigger.update()
    })

    gsap.ticker.add(updateLenis)
    gsap.ticker.lagSmoothing(0)

    const spacer = document.getElementById('spatial-scroll-spacer')
    const st = spacer
      ? ScrollTrigger.create({
          trigger: spacer,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
        })
      : null

    return () => {
      gsap.ticker.remove(updateLenis)
      st?.kill()
      lenis.destroy()
      lenisRef.current = null
    }
  }, [phase])

  // Pause/resume Lenis when modals or Pos 04 interior chamber are active
  useEffect(() => {
    const lenis = lenisRef.current
    if (!lenis) return
    if (isInsidePos04 || activeVideo !== null || lightboxItem !== null) {
      lenis.stop()
    } else {
      lenis.start()
    }
  }, [isInsidePos04, activeVideo, lightboxItem])

  // Smooth GSAP camera glide into / out of Pos 04 Chamber
  useEffect(() => {
    if (phase !== 'SPATIAL_TOUR') return
    const tween = gsap.to(chamberBlendRef.current, {
      value: isInsidePos04 ? 1 : 0,
      duration: 1.45,
      ease: 'power3.inOut',
      onUpdate: () => {
        setPos04ChamberBlend(chamberBlendRef.current.value)
      },
    })
    return () => {
      tween.kill()
    }
  }, [isInsidePos04, phase, setPos04ChamberBlend])

  // Handle Constellation HUD Quick-Jump & "Skip to Pos 05" / "Continue to Pos 05"
  useEffect(() => {
    if (!jumpRequest || phase !== 'SPATIAL_TOUR') return
    const targetT = jumpRequest.pos / 8
    const lenis = lenisRef.current
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)

    rawProgressRef.current = targetT
    if (lenis) {
      lenis.start()
      lenis.scrollTo(targetT * maxScroll, { immediate: false, duration: 1.25 })
    } else {
      window.scrollTo({ top: targetT * maxScroll, behavior: 'smooth' })
    }
  }, [jumpRequest, phase])

  // Instant realm switch preserves exact progress `t` and snaps onto target realm curve
  useEffect(() => {
    if (prevRealmRef.current !== activeRealm) {
      prevRealmRef.current = activeRealm
      snapNextFrameRef.current = true
    }
  }, [activeRealm])

  useFrame((state, rawDelta) => {
    if (phase !== 'SPATIAL_TOUR') return
    const dt = Math.min(rawDelta, 0.05)

    // Circular shortest-path damping for smooth infinite looping
    let diff = rawProgressRef.current - smoothProgressRef.current
    if (diff > 0.5) diff -= 1
    if (diff < -0.5) diff += 1
    smoothProgressRef.current = ((smoothProgressRef.current + diff * (1 - Math.exp(-6.5 * dt))) % 1 + 1) % 1

    const sample = sampleCameraState(
      activeRealm,
      smoothProgressRef.current,
      desiredPosRef.current,
      desiredQuatRef.current
    )

    // Blend camera into Pos 04 Chamber Interior when `chamberBlend > 0`
    const blend = chamberBlendRef.current.value
    if (blend > 0.001) {
      const gatePos = getStationCameraAnchor(activeRealm, 4)
      const interiorPos = getPos04InteriorCameraAnchor(activeRealm)
      desiredPosRef.current.copy(gatePos).lerp(interiorPos, blend)
      desiredQuatRef.current.identity()
    }

    // Gentle cursor look-around parallax
    const parallaxScale = blend > 0.5 ? 0.12 : 0.05
    scratchEulerRef.current.set(
      state.pointer.y * parallaxScale * 0.65,
      -state.pointer.x * parallaxScale,
      0,
      'YXZ'
    )
    offsetQuatRef.current.setFromEuler(scratchEulerRef.current)
    desiredQuatRef.current.multiply(offsetQuatRef.current)

    if (snapNextFrameRef.current) {
      camera.position.copy(desiredPosRef.current)
      camera.quaternion.copy(desiredQuatRef.current)
      snapNextFrameRef.current = false
    } else {
      const factor = 1 - Math.exp(-7.8 * dt)
      camera.position.lerp(desiredPosRef.current, factor)
      camera.quaternion.slerp(desiredQuatRef.current, factor)
    }

    setScrollTelemetry(smoothProgressRef.current, sample.nearestPos, sample.loopPortalIntensity)
  })

  return null
}
