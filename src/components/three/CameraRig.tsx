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

const HALF_PI = Math.PI / 2

/**
 * Dual-Curve CameraRig (Active during SPATIAL_TOUR):
 * - Drives smooth inertial scroll via Lenis + GSAP ScrollTrigger over `#spatial-scroll-spacer`.
 * - Maps scroll progress [0..1) cleanly onto either `divineCameraCurve` or `twilightCameraCurve`.
 * - At Pos 02 (Lore & Concave Hall of Costumes) and inside Pos 04 Chamber, grants full ±90°
 *   (-PI/2 to +PI/2) left/right head-turn freedom via cursor movement or drag, recentering
 *   smoothly when scrolling to another station.
 */
export function CameraRig() {
  const { camera, size } = useThree()
  const phase = useAppStore((s) => s.phase)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const isInsidePos04 = useAppStore((s) => s.isInsidePos04)
  const jumpRequest = useAppStore((s) => s.jumpRequest)
  const activeVideo = useAppStore((s) => s.activeVideo)
  const lightboxItem = useAppStore((s) => s.lightboxItem)
  const isPortfolioOpen = useAppStore((s) => s.isPortfolioOpen)
  const pos07SkyView = useAppStore((s) => s.pos07SkyView)
  const setScrollTelemetry = useAppStore((s) => s.setScrollTelemetry)
  const setPos04ChamberBlend = useAppStore((s) => s.setPos04ChamberBlend)

  const lenisRef = useRef<Lenis | null>(null)
  const rawProgressRef = useRef(0)
  const smoothProgressRef = useRef(0)
  const chamberBlendRef = useRef({ value: 0 })
  const skyRocketBlendRef = useRef({ value: 0 })
  const prevRealmRef = useRef(activeRealm)
  const snapNextFrameRef = useRef(false)

  // ±90° / 360° Manual drag-only yaw state (active at Pos 02 Concave Hall, Pos 04 Interior & Pos 07 Danger Zone)
  const freeYawRef = useRef(0)
  const targetFreeYawRef = useRef(0)
  const isDraggingLookRef = useRef(false)
  const lastPointerXRef = useRef(0)
  const touchStartXRef = useRef(0)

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

  // Manual drag & slide listeners for Pos 02 (±90°), Pos 04 Interior (360°), and Pos 07 Danger Zone (±45°)
  useEffect(() => {
    if (phase !== 'SPATIAL_TOUR') return

    const applyDragDelta = (dx: number) => {
      const st = useAppStore.getState()
      const inDangerSky = st.pos07SkyView === 'danger_zone'
      if (st.currentPos !== 2 && !st.isInsidePos04 && !inDangerSky) return
      const sens = st.lookSensitivity
      if (st.isInsidePos04) {
        targetFreeYawRef.current += dx * 0.0036 * sens
      } else if (inDangerSky) {
        targetFreeYawRef.current = THREE.MathUtils.clamp(
          targetFreeYawRef.current + dx * 0.003 * sens,
          -1.35,
          1.35
        )
      } else {
        targetFreeYawRef.current = THREE.MathUtils.clamp(
          targetFreeYawRef.current + dx * 0.0032 * sens,
          -HALF_PI,
          HALF_PI
        )
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest('button, a, input')) return
      isDraggingLookRef.current = true
      lastPointerXRef.current = e.clientX
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingLookRef.current) return
      const dx = e.clientX - lastPointerXRef.current
      lastPointerXRef.current = e.clientX
      applyDragDelta(dx)
    }

    const onPointerUp = () => {
      isDraggingLookRef.current = false
    }

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 0) return
      touchStartXRef.current = e.touches[0].clientX
    }

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0) return
      const tx = e.touches[0].clientX
      const dx = tx - touchStartXRef.current
      touchStartXRef.current = tx
      applyDragDelta(dx)
    }

    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    window.addEventListener('mouseleave', onPointerUp)
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })

    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      window.removeEventListener('mouseleave', onPointerUp)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
    }
  }, [phase])

  // Initialize Lenis + GSAP ScrollTrigger during SPATIAL_TOUR
  useEffect(() => {
    if (phase !== 'SPATIAL_TOUR') return

    const initialT = useAppStore.getState().scrollProgress
    rawProgressRef.current = initialT
    smoothProgressRef.current = initialT
    freeYawRef.current = 0
    targetFreeYawRef.current = 0
    snapNextFrameRef.current = true

    const lenis = new Lenis({
      duration: 1.35,
      smoothWheel: true,
      infinite: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.4,
    })
    lenisRef.current = lenis

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    const targetY = initialT * maxScroll
    window.scrollTo(0, targetY)
    lenis.scrollTo(targetY, { immediate: true })

    const updateLenis = (time: number) => {
      lenis.raf(time * 1000)
    }

    lenis.on('scroll', ({ progress }: { progress: number }) => {
      const st = useAppStore.getState()
      if (st.isInsidePos04 || st.pos07SkyView !== null) return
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

  // Pause/resume Lenis when modals, Pos 04 interior chamber, or Pos 07 sky realms are active
  useEffect(() => {
    const lenis = lenisRef.current
    if (!lenis) return
    if (
      isInsidePos04 ||
      pos07SkyView !== null ||
      activeVideo !== null ||
      lightboxItem !== null ||
      isPortfolioOpen
    ) {
      lenis.stop()
    } else {
      lenis.start()
    }
  }, [isInsidePos04, pos07SkyView, activeVideo, lightboxItem, isPortfolioOpen])

  // Smooth zero-jank GSAP camera glide into / out of Pos 04 Chamber (pure ref tween — zero React re-renders per frame)
  useEffect(() => {
    if (phase !== 'SPATIAL_TOUR') return
    const targetVal = isInsidePos04 ? 1 : 0
    const tween = gsap.to(chamberBlendRef.current, {
      value: targetVal,
      duration: 1.1,
      ease: 'power2.inOut',
      onComplete: () => {
        setPos04ChamberBlend(targetVal)
      },
    })
    return () => {
      tween.kill()
    }
  }, [isInsidePos04, phase, setPos04ChamberBlend])

  // Rocket-launch upward ascent / smooth descent for Pos 07 Sky Realms (Danger Zone & Rayder Showcase)
  useEffect(() => {
    if (phase !== 'SPATIAL_TOUR') {
      skyRocketBlendRef.current.value = 0
      return
    }
    targetFreeYawRef.current = 0
    const targetVal = pos07SkyView !== null ? 1 : 0
    const tween = gsap.to(skyRocketBlendRef.current, {
      value: targetVal,
      duration: targetVal === 1 ? 0.95 : 0.85,
      ease: targetVal === 1 ? 'power2.out' : 'power2.inOut',
    })
    return () => {
      tween.kill()
    }
  }, [pos07SkyView, phase])

  // Auto-Play Tour: smoothly advances Pos 00 -> Pos 07 -> Pos 00 every autoPlayIntervalSec seconds
  const autoPlayActive = useAppStore((s) => s.autoPlayActive)
  const autoPlayIntervalSec = useAppStore((s) => s.autoPlayIntervalSec)
  useEffect(() => {
    if (phase !== 'SPATIAL_TOUR' || !autoPlayActive) return
    const ms = Math.max(1000, autoPlayIntervalSec * 1000)
    const timer = window.setInterval(() => {
      const st = useAppStore.getState()
      if (
        st.phase !== 'SPATIAL_TOUR' ||
        !st.autoPlayActive ||
        st.isInsidePos04 ||
        st.pos07SkyView !== null ||
        st.activeVideo !== null ||
        st.lightboxItem !== null ||
        st.isPortfolioOpen
      ) {
        return
      }
      const nextPos = ((st.currentPos + 1) % 8) as 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7
      st.jumpToPos(nextPos)
    }, ms)
    return () => window.clearInterval(timer)
  }, [phase, autoPlayActive, autoPlayIntervalSec])

  // Handle Constellation HUD Quick-Jump & "Skip to Pos 05" / "Continue to Pos 05"
  useEffect(() => {
    if (!jumpRequest || phase !== 'SPATIAL_TOUR') return
    const targetT = jumpRequest.pos / 8
    const lenis = lenisRef.current
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)

    targetFreeYawRef.current = 0
    rawProgressRef.current = targetT
    if (lenis) {
      lenis.start()
      lenis.scrollTo(targetT * maxScroll, { immediate: false, duration: 1.25 })
    } else {
      window.scrollTo({ top: targetT * maxScroll, behavior: 'smooth' })
    }
  }, [jumpRequest, phase])

  // Per-realm position memory: switching Divine <-> Twilight resumes the target realm's last landed position
  useEffect(() => {
    if (prevRealmRef.current !== activeRealm) {
      prevRealmRef.current = activeRealm
      const savedT = useAppStore.getState().realmProgress[activeRealm] ?? 0
      rawProgressRef.current = savedT
      smoothProgressRef.current = savedT
      freeYawRef.current = 0
      targetFreeYawRef.current = 0
      chamberBlendRef.current.value = 0
      skyRocketBlendRef.current.value = 0
      snapNextFrameRef.current = true

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      const targetY = savedT * maxScroll
      const lenis = lenisRef.current
      if (lenis) {
        lenis.start()
        lenis.scrollTo(targetY, { immediate: true })
      } else {
        window.scrollTo(0, targetY)
      }
    }
  }, [activeRealm])

  useFrame((state, rawDelta) => {
    if (phase !== 'SPATIAL_TOUR') return
    const dt = Math.min(rawDelta, 0.05)
    const cinemaActive = useAppStore.getState().cinemaModeActive

    if (cinemaActive) {
      // Autonomous Cinematic POV flight: silky 36-second sweeping showcase through all 8 stations
      rawProgressRef.current = (rawProgressRef.current + dt / 36) % 1
    }

    // Circular shortest-path damping for smooth infinite looping
    let diff = rawProgressRef.current - smoothProgressRef.current
    if (diff > 0.5) diff -= 1
    if (diff < -0.5) diff += 1
    const scrollVel = Math.abs(diff)
    smoothProgressRef.current = ((smoothProgressRef.current + diff * (1 - Math.exp(-6.5 * dt))) % 1 + 1) % 1

    const sample = sampleCameraState(
      activeRealm,
      smoothProgressRef.current,
      desiredPosRef.current,
      desiredQuatRef.current
    )

    // Smoothly blend position AND orientation into / out of Pos 04 Chamber (zero snap or hitch)
    const blend = chamberBlendRef.current.value
    if (blend > 0.0005) {
      const gatePos = getStationCameraAnchor(activeRealm, 4)
      const interiorPos = getPos04InteriorCameraAnchor(activeRealm)
      desiredPosRef.current.copy(gatePos).lerp(interiorPos, blend)
      const identityQuat = new THREE.Quaternion()
      desiredQuatRef.current.slerp(identityQuat, blend)
    }

    // Rocket-launch straight upward (+68m) into Pos 07 Sky Realms (Danger Zone / Rayder Showcase)
    const skyBlend = skyRocketBlendRef.current.value
    if (skyBlend > 0.0005) {
      const pos07Anchor = getStationCameraAnchor(activeRealm, 7)
      desiredPosRef.current.set(
        pos07Anchor.x,
        pos07Anchor.y + 68 * skyBlend,
        pos07Anchor.z + 2.5 * skyBlend
      )
      const launchPitch = Math.sin(skyBlend * Math.PI) * 0.24
      scratchEulerRef.current.set(launchPitch, 0, 0, 'YXZ')
      offsetQuatRef.current.setFromEuler(scratchEulerRef.current)
      desiredQuatRef.current.slerp(offsetQuatRef.current, Math.min(1, skyBlend * 1.4))
    }

    // Full 360° manual drag look inside Pos 04 Chamber; ±90° at Pos 02; ±77° inside Pos 07 Danger Zone
    const isInsideChamber = blend > 0.6
    const isPos02Look = sample.nearestPos === 2 && scrollVel < 0.018
    const isDangerSkyLook = skyBlend > 0.6 && useAppStore.getState().pos07SkyView === 'danger_zone'

    if (!isInsideChamber && !isPos02Look && !isDangerSkyLook) {
      const twoPi = Math.PI * 2
      targetFreeYawRef.current = targetFreeYawRef.current % twoPi
      targetFreeYawRef.current = THREE.MathUtils.damp(targetFreeYawRef.current, 0, 7.5, dt)
    }

    freeYawRef.current = THREE.MathUtils.damp(freeYawRef.current, targetFreeYawRef.current, 8.8, dt)

    if (cinemaActive) {
      // Sweeping Cinematic Director POV: gentle orbital lateral dolly + vertical crane + filmic yaw/pitch/roll
      const t = state.clock.getElapsedTime()
      desiredPosRef.current.x += Math.sin(t * 0.48) * 1.85
      desiredPosRef.current.y += Math.sin(t * 0.36 + 0.8) * 0.72 + 0.22
      desiredPosRef.current.z += Math.cos(t * 0.42) * 0.85

      const cinemaYaw = Math.sin(t * 0.48) * 0.14
      const cinemaPitch = Math.sin(t * 0.36 + 0.8) * 0.045 - 0.015
      const cinemaRoll = Math.sin(t * 0.48) * 0.018
      scratchEulerRef.current.set(cinemaPitch, cinemaYaw, cinemaRoll, 'YXZ')
      offsetQuatRef.current.setFromEuler(scratchEulerRef.current)
      desiredQuatRef.current.multiply(offsetQuatRef.current)
    } else {
      const parallaxScale =
        sample.nearestPos === 3 || sample.nearestPos === 4 || skyBlend > 0.05 ? 0 : 0.028
      scratchEulerRef.current.set(
        state.pointer.y * parallaxScale * 0.6,
        freeYawRef.current - state.pointer.x * parallaxScale,
        0,
        'YXZ'
      )
      offsetQuatRef.current.setFromEuler(scratchEulerRef.current)
      desiredQuatRef.current.multiply(offsetQuatRef.current)
    }

    if (snapNextFrameRef.current) {
      camera.position.copy(desiredPosRef.current)
      camera.quaternion.copy(desiredQuatRef.current)
      snapNextFrameRef.current = false
    } else if (skyBlend > 0.0005 && skyBlend < 0.9995) {
      // Follow GSAP's easing curve directly during rocket flight (no double-damping lag)
      camera.position.copy(desiredPosRef.current)
      camera.quaternion.slerp(desiredQuatRef.current, 1 - Math.exp(-14 * dt))
    } else {
      const factor = 1 - Math.exp(-(cinemaActive ? 4.2 : 7.8) * dt)
      camera.position.lerp(desiredPosRef.current, factor)
      camera.quaternion.slerp(desiredQuatRef.current, factor)
    }

    setScrollTelemetry(smoothProgressRef.current, sample.nearestPos, sample.loopPortalIntensity)
  })

  return null
}
