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

  const cinemaTimeRef = useRef(0)
  const cinemaPos04EnteredRef = useRef(false)
  const cinemaPos04ExitedRef = useRef(false)

  // Reset Cinema POV timeline whenever Cinema Mode starts, stops, or enters SPATIAL_TOUR from Dashboard
  const cinemaModeActive = useAppStore((s) => s.cinemaModeActive)
  useEffect(() => {
    if (!cinemaModeActive || phase === 'SPATIAL_TOUR') {
      cinemaTimeRef.current = 0
      cinemaPos04EnteredRef.current = false
      cinemaPos04ExitedRef.current = false
      if (cinemaModeActive && phase === 'SPATIAL_TOUR') {
        rawProgressRef.current = 0
        smoothProgressRef.current = 0
        targetFreeYawRef.current = 0
        freeYawRef.current = 0
      }
    }
  }, [cinemaModeActive, phase])

  useFrame((state, rawDelta) => {
    if (phase !== 'SPATIAL_TOUR') return
    const dt = Math.min(rawDelta, 0.05)
    const st = useAppStore.getState()
    const cinemaActive = st.cinemaModeActive
    let cinemaYawOverride = 0

    if (cinemaActive) {
      cinemaTimeRef.current += dt
      const t = cinemaTimeRef.current

      // Smooth cubic easing helper
      const easeInOut = (u: number) => {
        const c = THREE.MathUtils.clamp(u, 0, 1)
        return c * c * (3 - 2 * c)
      }

      // Precision One-Shot Choreography (44.0s total, stops cleanly at Pos 00 — NO looping!):
      //  0.0 -  3.5s : Pos 00 (Beranda) — pan right & left clearly
      //  3.5 -  5.5s : Glide Pos 00 -> Pos 01 (1/8)
      //  5.5 -  8.0s : Pos 01 (Profil) — hold clearly
      //  8.0 - 10.0s : Glide Pos 01 -> Pos 02 (2/8)
      // 10.0 - 15.5s : Pos 02 (Lore & Kostum) — pan right -> left -> center (±44°) to reveal all 5 costumes
      // 15.5 - 17.5s : Glide Pos 02 -> Pos 03 (3/8)
      // 17.5 - 20.5s : Pos 03 (Media Vortex) — hold steady for 3 full seconds
      // 20.5 - 22.5s : Glide Pos 03 -> Pos 04 (4/8)
      // 22.5 - 29.0s : Enter Pos 04 Gallery Room -> rotate 360° slowly for 5 full seconds (23.5–28.5s) -> exit
      // 29.0 - 31.5s : Glide Pos 04 -> Pos 05 (5/8) & view Jadwal
      // 31.5 - 35.0s : Glide Pos 05 -> Pos 06 (6/8) & view Tagar & Aturan
      // 35.0 - 38.5s : Glide Pos 06 -> Pos 07 (7/8) & view Dukungan
      // 38.5 - 42.5s : Glide Pos 07 -> Pos 00 (1.0 -> 0.0) & STOP cleanly!
      if (t < 3.5) {
        rawProgressRef.current = 0
        cinemaYawOverride = Math.sin((t / 3.5) * Math.PI * 2) * 0.24
      } else if (t < 5.5) {
        rawProgressRef.current = THREE.MathUtils.lerp(0, 1 / 8, easeInOut((t - 3.5) / 2.0))
      } else if (t < 8.0) {
        rawProgressRef.current = 1 / 8
      } else if (t < 10.0) {
        rawProgressRef.current = THREE.MathUtils.lerp(1 / 8, 2 / 8, easeInOut((t - 8.0) / 2.0))
      } else if (t < 15.5) {
        rawProgressRef.current = 2 / 8
        // Pan right -> left -> center so all 5 costumes are showcased clearly
        cinemaYawOverride = Math.sin(((t - 10.0) / 5.5) * Math.PI * 2) * 0.78
      } else if (t < 17.5) {
        rawProgressRef.current = THREE.MathUtils.lerp(2 / 8, 3 / 8, easeInOut((t - 15.5) / 2.0))
      } else if (t < 20.5) {
        // Hold steady at Pos 03 Media for 3 full seconds
        rawProgressRef.current = 3 / 8
      } else if (t < 22.5) {
        rawProgressRef.current = THREE.MathUtils.lerp(3 / 8, 4 / 8, easeInOut((t - 20.5) / 2.0))
      } else if (t < 29.5) {
        rawProgressRef.current = 4 / 8
        if (!cinemaPos04EnteredRef.current) {
          cinemaPos04EnteredRef.current = true
          st.enterPos04Chamber()
        }
        // Slow, silky 360° full rotation inside Pos 04 Gallery for 5 full seconds (23.5s -> 28.5s)
        if (t >= 23.5 && t <= 28.5) {
          const rotU = (t - 23.5) / 5.0
          cinemaYawOverride = easeInOut(rotU) * Math.PI * 2
        } else if (t > 28.5 && !cinemaPos04ExitedRef.current) {
          cinemaPos04ExitedRef.current = true
          st.exitPos04Chamber(false)
        }
      } else if (t < 31.5) {
        rawProgressRef.current = THREE.MathUtils.lerp(4 / 8, 5 / 8, easeInOut((t - 29.5) / 2.0))
      } else if (t < 33.2) {
        rawProgressRef.current = 5 / 8
      } else if (t < 35.2) {
        rawProgressRef.current = THREE.MathUtils.lerp(5 / 8, 6 / 8, easeInOut((t - 33.2) / 2.0))
      } else if (t < 36.8) {
        rawProgressRef.current = 6 / 8
      } else if (t < 38.8) {
        rawProgressRef.current = THREE.MathUtils.lerp(6 / 8, 7 / 8, easeInOut((t - 36.8) / 2.0))
      } else if (t < 40.5) {
        rawProgressRef.current = 7 / 8
      } else if (t < 43.2) {
        rawProgressRef.current = THREE.MathUtils.lerp(7 / 8, 0.9995, easeInOut((t - 40.5) / 2.7))
      } else {
        // Land back cleanly at Pos 00 and STOP (never loops!)
        rawProgressRef.current = 0
        smoothProgressRef.current = 0
        st.stopCinemaMode()
      }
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
      scratchEulerRef.current.set(0, cinemaYawOverride, 0, 'YXZ')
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
      const factor = 1 - Math.exp(-(cinemaActive ? 5.2 : 7.8) * dt)
      camera.position.lerp(desiredPosRef.current, factor)
      camera.quaternion.slerp(desiredQuatRef.current, factor)
    }

    setScrollTelemetry(smoothProgressRef.current, sample.nearestPos, sample.loopPortalIntensity)
  })

  return null
}
