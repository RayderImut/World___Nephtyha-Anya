import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore } from '../../store/useAppStore'
import type { Gallery360Item } from '../../types/data'
import { resolveTexture, SHARED_ASSETS } from '../../utils/AssetRegistry'
import { CharacterDepthPlane } from './CharacterDepthPlane'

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
    () => resolveTexture(item.path, 'twilight', 'card', item.title.en, item.subtitle.en, item.index),
    [item]
  )

  const x = Math.sin(angle) * radius
  const z = -Math.cos(angle) * radius
  const y = 1.65 + Math.sin(angle * 3) * 0.32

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
      {/* Subtle luminous hairline frame */}
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[1.66, 2.08]} />
        <meshBasicMaterial
          color={hovered ? '#F6D365' : '#00F0FF'}
          transparent
          opacity={hovered ? 0.55 : 0.22}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh>
        <planeGeometry args={[1.56, 1.98]} />
        <meshBasicMaterial map={texture} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  )
}

/**
 * Phase 1: Pos Cover — 360° Free-Look Home
 * - Click-and-drag / touch-drag 360° camera look around from center (0, 1.7, 0).
 * - Right side default view: 16:9 transparent cover_main.webp CharacterDepthPlane.
 * - Surrounding 360° circular ring of 20 casual 3D CGI Live2D frames.
 */
export function Cover360Scene() {
  const { camera, gl } = useThree()
  const galleryItems = useAppStore((s) => s.data.gallery360?.items ?? [])
  const lang = useAppStore((s) => s.lang)
  const setLightboxItem = useAppStore((s) => s.setLightboxItem)

  const yawRef = useRef(0)
  const pitchRef = useRef(0)
  const targetYawRef = useRef(0)
  const targetPitchRef = useRef(0)
  const isDraggingRef = useRef(false)
  const lastPointerRef = useRef({ x: 0, y: 0 })
  const eulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'))

  useEffect(() => {
    camera.position.set(0, 1.7, 0)
    const dom = gl.domElement

    const onPointerDown = (e: PointerEvent) => {
      if (e.target !== dom) return
      isDraggingRef.current = true
      lastPointerRef.current = { x: e.clientX, y: e.clientY }
    }
    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return
      const dx = e.clientX - lastPointerRef.current.x
      const dy = e.clientY - lastPointerRef.current.y
      lastPointerRef.current = { x: e.clientX, y: e.clientY }
      targetYawRef.current += dx * 0.0052
      targetPitchRef.current = THREE.MathUtils.clamp(targetPitchRef.current + dy * 0.0034, -0.42, 0.42)
    }
    const onPointerUp = () => {
      isDraggingRef.current = false
    }
    const onWheel = (e: WheelEvent) => {
      if (useAppStore.getState().lightboxItem) return
      targetYawRef.current -= e.deltaY * 0.0018
    }

    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    window.addEventListener('wheel', onWheel, { passive: true })

    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      window.removeEventListener('wheel', onWheel)
      document.body.style.cursor = 'auto'
    }
  }, [camera, gl])

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    yawRef.current = THREE.MathUtils.damp(yawRef.current, targetYawRef.current, 6.2, dt)
    pitchRef.current = THREE.MathUtils.damp(pitchRef.current, targetPitchRef.current, 6.2, dt)

    const parallaxX = -state.pointer.x * 0.04
    const parallaxY = state.pointer.y * 0.025
    eulerRef.current.set(pitchRef.current + parallaxY, yawRef.current + parallaxX, 0, 'YXZ')
    camera.quaternion.setFromEuler(eulerRef.current)
    camera.position.lerp(new THREE.Vector3(0, 1.7, 0), 1 - Math.exp(-6 * dt))
  })

  const handleSelect = (item: Gallery360Item) => {
    setLightboxItem({
      title: item.title[lang],
      subtitle: item.subtitle[lang],
      caption: item.caption[lang],
      assetPath: item.path,
      realm: 'twilight',
      variant: 'card',
      slotIndex: item.index,
    })
  }

  // Distribute 20 casual photos on the 360° ring, leaving a clean forward hero window around angle 0
  const ringFrames = useMemo(() => {
    const count = galleryItems.length
    if (count === 0) return []
    const startAngle = 0.42
    const endAngle = Math.PI * 2 - 0.42
    return galleryItems.map((item, idx) => {
      const ratio = count > 1 ? idx / (count - 1) : 0
      const angle = startAngle + ratio * (endAngle - startAngle)
      return { item, angle }
    })
  }, [galleryItems])

  return (
    <group>
      {/* Ambient architectural sanctuary floor ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, 0]}>
        <ringGeometry args={[7.2, 11.4, 96]} />
        <meshBasicMaterial color="#D4AF37" transparent opacity={0.14} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.34, 0]}>
        <ringGeometry args={[11.4, 11.55, 96]} />
        <meshBasicMaterial color="#00F0FF" transparent opacity={0.28} side={THREE.DoubleSide} />
      </mesh>

      {/* Right-Side Default View Hero Cover: 16:9 Transparent Egyptian Queen */}
      <CharacterDepthPlane
        assetPath={SHARED_ASSETS.cover_main.path}
        realm="divine"
        title={SHARED_ASSETS.cover_main.title}
        subtitle={SHARED_ASSETS.cover_main.subtitle}
        width={6.6}
        height={3.72}
        position={[2.05, 1.75, -6.4]}
        rotation={[0, -0.22, 0]}
        parallaxStrength={0.18}
        breathingAmplitude={0.05}
      />

      {/* Surrounding 360° Ring of 20 Casual Live2D CGI Photos */}
      {ringFrames.map(({ item, angle }) => (
        <Gallery360Frame
          key={item.id}
          item={item}
          angle={angle}
          radius={9.8}
          onSelect={handleSelect}
        />
      ))}
    </group>
  )
}
