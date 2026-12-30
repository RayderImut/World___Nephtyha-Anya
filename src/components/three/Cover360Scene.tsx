import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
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
    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);

    vec3 horizonGold = vec3(0.98, 0.84, 0.45);
    vec3 midSunlit = vec3(1.0, 0.96, 0.78);
    vec3 zenithClear = vec3(0.86, 0.94, 1.0);

    vec3 col = mix(horizonGold, midSunlit, smoothstep(0.46, 0.64, h));
    col = mix(col, zenithClear, smoothstep(0.64, 0.92, h));
    gl_FragColor = vec4(col, 1.0);
  }
`

interface GalleryFrameProps {
  item: Gallery360Item
  angle: number
  radius: number
  onSelect: (item: Gallery360Item) => void
}

function Gallery360Frame({ item, angle, radius, onSelect }: GalleryFrameProps) {
  const [hovered, setHovered] = useState(false)
  const meshRef = useRef<THREE.Group>(null)

  const texture = useMemo(
    () => resolveTexture(item.path, 'divine', 'card', item.title.en, item.subtitle.en, item.index),
    [item]
  )

  const x = Math.sin(angle) * radius
  const z = -Math.cos(angle) * radius
  const y = 1.72 + Math.sin(angle * 3) * 0.28

  useFrame((_, rawDelta) => {
    if (!meshRef.current) return
    const dt = Math.min(rawDelta, 0.05)
    const targetScale = hovered ? 1.12 : 1.0
    meshRef.current.scale.setScalar(
      THREE.MathUtils.damp(meshRef.current.scale.x, targetScale, 8, dt)
    )
  })

  return (
    <group
      ref={meshRef}
      position={[x, y, z]}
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
        e.stopPropagation()
        onSelect(item)
      }}
    >
      {/* Warm Golden Hairline Frame */}
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[1.7, 2.12]} />
        <meshBasicMaterial
          color={hovered ? '#D4AF37' : '#E8C15A'}
          transparent
          opacity={hovered ? 0.78 : 0.36}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh>
        <planeGeometry args={[1.58, 2.0]} />
        <meshBasicMaterial map={texture} side={THREE.DoubleSide} toneMapped={false} />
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
 */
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
  const cursorNormRef = useRef({ x: 0, y: 0, active: false })
  const isDraggingRef = useRef(false)
  const lastPointerRef = useRef({ x: 0, y: 0 })
  const touchStartRef = useRef({ x: 0, y: 0 })
  const wheelAccumRef = useRef(0)
  const transitionedRef = useRef(false)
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
    wheelAccumRef.current = 0
    transitionedRef.current = false

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest('button, a')) return
      isDraggingRef.current = true
      lastPointerRef.current = { x: e.clientX, y: e.clientY }
    }

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1
      const ny = -((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1)
      cursorNormRef.current = { x: nx, y: ny, active: true }
      targetPitchRef.current = THREE.MathUtils.clamp(ny * 0.22, -0.36, 0.38)

      if (!isDraggingRef.current) return
      const dx = e.clientX - lastPointerRef.current.x
      const dy = e.clientY - lastPointerRef.current.y
      lastPointerRef.current = { x: e.clientX, y: e.clientY }
      targetYawRef.current += dx * 0.0055
      targetPitchRef.current = THREE.MathUtils.clamp(targetPitchRef.current + dy * 0.0034, -0.42, 0.42)
    }

    const onPointerUp = () => {
      isDraggingRef.current = false
    }

    const onPointerLeave = () => {
      isDraggingRef.current = false
      cursorNormRef.current.active = false
    }

    // Scroll down directly enters Dashboard Portal without needing to click a button
    const onWheel = (e: WheelEvent) => {
      if (useAppStore.getState().lightboxItem || transitionedRef.current) return
      if (e.deltaY > 0) {
        wheelAccumRef.current += e.deltaY
        if (wheelAccumRef.current >= 42) {
          transitionedRef.current = true
          returnToDashboardPortal()
        }
      } else {
        wheelAccumRef.current = Math.max(0, wheelAccumRef.current + e.deltaY)
      }
    }

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 0) return
      touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    }

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0 || useAppStore.getState().lightboxItem || transitionedRef.current) return
      const dx = e.touches[0].clientX - touchStartRef.current.x
      const dy = e.touches[0].clientY - touchStartRef.current.y
      // Vertical swipe-up (scroll down gesture) enters Dashboard directly
      if (dy < -65 && Math.abs(dy) > Math.abs(dx) * 1.4) {
        transitionedRef.current = true
        returnToDashboardPortal()
        return
      }
      targetYawRef.current += dx * 0.0052
      touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    }

    const onResetView = () => {
      // Snap back to closest multiple of 2*PI (front hero stage)
      const twoPi = Math.PI * 2
      targetYawRef.current = Math.round(targetYawRef.current / twoPi) * twoPi
      targetPitchRef.current = 0
    }

    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    window.addEventListener('mouseleave', onPointerLeave)
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('nephthya:reset-cover-view', onResetView)

    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      window.removeEventListener('mouseleave', onPointerLeave)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('nephthya:reset-cover-view', onResetView)
      document.body.style.cursor = 'auto'
    }
  }, [camera, returnToDashboardPortal])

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

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)

    // Smooth cursor-driven 360° panoramic rotation when moving/playing with cursor
    if (cursorNormRef.current.active && !isDraggingRef.current && !useAppStore.getState().lightboxItem) {
      const nx = cursorNormRef.current.x
      const deadzone = 0.22
      if (Math.abs(nx) > deadzone) {
        const strength = Math.pow((Math.abs(nx) - deadzone) / (1 - deadzone), 1.35)
        // Moving cursor right rotates view right (-yaw); moving cursor left rotates view left (+yaw)
        targetYawRef.current -= Math.sign(nx) * strength * 1.65 * dt
      }
    }

    yawRef.current = THREE.MathUtils.damp(yawRef.current, targetYawRef.current, 6.0, dt)
    pitchRef.current = THREE.MathUtils.damp(pitchRef.current, targetPitchRef.current, 5.5, dt)

    const subtleCenterParallax = -cursorNormRef.current.x * 0.06
    eulerRef.current.set(pitchRef.current, yawRef.current + subtleCenterParallax, 0, 'YXZ')
    camera.quaternion.setFromEuler(eulerRef.current)
    camera.position.lerp(new THREE.Vector3(0, 1.7, 0), 1 - Math.exp(-6 * dt))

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

      {/* Sunlit Golden Desert Horizon Floor & Soft Dune Ridges */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.2, 0]}>
        <circleGeometry args={[210, 64]} />
        <meshStandardMaterial color="#F6D884" roughness={0.88} metalness={0.05} />
      </mesh>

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

      {/* Distant Monumental 3D Egyptian Pyramids & Obelisks on the Forward Horizon */}
      <DistantEgyptianPyramid position={[-25, -4.2, -82]} radius={12.5} height={16.2} />
      <DistantEgyptianPyramid position={[-2, -4.2, -104]} radius={19.5} height={24.0} withHalo />
      <DistantEgyptianPyramid position={[25, -4.2, -78]} radius={11.5} height={14.8} />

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
        distanceFactor={4}
        position={[-2.45, 1.72, -6.8]}
        rotation={[0, 0.06, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div className="w-[410px] select-none space-y-3.5 text-[#2C1E16]">
          <p className="borderless-eyebrow text-[11px] text-[#9A6B12]">
            UVER ID · 3RD GENERATION · ☀️☥
          </p>

          <h1 className="borderless-heading text-4xl font-bold text-[#2C1E16]">
            Nephthya
            <br />
            Anya
          </h1>

          <div className="hairline-rule w-48" />

          <p className="borderless-body text-[13.5px] leading-relaxed text-[#3A271B]">
            {biodata?.intro.summary[lang] ??
              "Twilight's Shroud of The Endless Sky — Nephthya Anya, UVER ID 3rd Generation VTuber."}
          </p>

          <div className="flex items-center gap-6 pt-1">
            {(biodata?.stats ?? []).map((st) => (
              <div key={st.key}>
                <div className="borderless-eyebrow text-[9.5px] text-[#9A6B12]">{st.label[lang]}</div>
                <div className="font-display text-sm font-bold text-[#2C1E16] mt-0.5">
                  {st.value[lang]}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <button
              id="enter-dashboard-btn"
              type="button"
              onClick={returnToDashboardPortal}
              style={{ pointerEvents: 'auto' }}
              className="editorial-cta text-xs text-[#7A520B]"
            >
              <span>
                {lang === 'id'
                  ? '↓ Gulir ke Bawah untuk Masuk Mode Dashboard'
                  : '↓ Scroll Down to Enter Dashboard Mode'}
              </span>
            </button>
          </div>
        </div>
      </Html>

      {/* Right Side of Front Floating Block: Large 16:9 Transparent Main Cover Character */}
      <CharacterDepthPlane
        assetPath={SHARED_ASSETS.cover_main.path}
        realm="divine"
        title={SHARED_ASSETS.cover_main.title}
        subtitle={SHARED_ASSETS.cover_main.subtitle}
        width={5.25}
        height={2.96}
        position={[2.42, 1.72, -6.8]}
        rotation={[0, -0.07, 0]}
        parallaxStrength={0.14}
        breathingAmplitude={0.048}
      />

      {/* Surrounding 360° Ring of 20 Casual Photos (Sides & Back ONLY — Zero Behind Main Stage) */}
      {ringFrames.map(({ item, angle }) => (
        <Gallery360Frame
          key={item.id}
          item={item}
          angle={angle}
          radius={10.6}
          onSelect={handleSelect}
        />
      ))}
    </group>
  )
}
