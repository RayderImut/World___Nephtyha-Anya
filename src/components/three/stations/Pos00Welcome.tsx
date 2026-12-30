import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useAppStore } from '../../../store/useAppStore'
import { REALM_ASSETS, resolveTexture } from '../../../utils/AssetRegistry'
import { CharacterDepthPlane } from '../CharacterDepthPlane'
import { StationFocusGroup } from './StationFocusGroup'

/**
 * POS 00 — Welcome Landing
 * Divine  : Sunlit Welcome Courtyard
 * Twilight: Obsidian Welcome Ruins
 * - Borderless identity summary
 * - Large transparent CharacterDepthPlane (pos00_welcome.webp) with cursor floating idle
 * - Surrounding 360° casual photo orbit ring
 */
export function Pos00Welcome() {
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const currentPos = useAppStore((s) => s.currentPos)
  const biodata = useAppStore((s) => s.data.biodata)
  const galleryItems = useAppStore((s) => s.data.gallery360?.items ?? [])
  const setLightboxItem = useAppStore((s) => s.setLightboxItem)

  const ringRef = useRef<THREE.Group>(null)
  const isDivine = activeRealm === 'divine'
  const spec = REALM_ASSETS[activeRealm].pos00_welcome

  const ringItems = useMemo(() => galleryItems.slice(0, 12), [galleryItems])

  useFrame((state) => {
    if (ringRef.current) {
      ringRef.current.rotation.y = state.clock.getElapsedTime() * 0.06
    }
  })

  return (
    <StationFocusGroup index={0}>
      {/* Monumental Floor Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.4, 0]}>
        <ringGeometry args={[5.4, 6.2, 72]} />
        <meshBasicMaterial
          color={isDivine ? '#D4AF37' : '#00F0FF'}
          transparent
          opacity={0.32}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Large Welcoming 2.5D Transparent Character */}
      <CharacterDepthPlane
        assetPath={spec.path}
        realm={activeRealm}
        title={spec.title}
        subtitle={spec.subtitle}
        width={4.8}
        height={6.6}
        position={[3.1, 0.1, 0.8]}
        rotation={[0, -0.18, 0]}
        anchorY={spec.anchorY}
        scale={spec.scale}
        parallaxStrength={0.28}
        breathingAmplitude={0.07}
      />

      {/* Surrounding 360° Casual Photo Ring (Sides & Back around Pos 00 Camera — Clear Front Stage) */}
      <group ref={ringRef} position={[0, 0.5, 12.5]}>
        {ringItems.map((item, idx) => {
          const startAngle = 1.08
          const endAngle = Math.PI * 2 - 1.08
          const ratio = ringItems.length > 1 ? idx / (ringItems.length - 1) : 0
          const angle = startAngle + ratio * (endAngle - startAngle)
          const r = 10.6
          const x = Math.sin(angle) * r
          const z = -Math.cos(angle) * r
          const tex = resolveTexture(item.path, activeRealm, 'card', item.title.en, item.subtitle.en, item.index)
          return (
            <mesh
              key={item.id}
              position={[x, Math.sin(angle * 2) * 0.45, z]}
              rotation={[0, -angle, 0]}
              onClick={(e) => {
                e.stopPropagation()
                setLightboxItem({
                  title: item.title[lang],
                  subtitle: item.subtitle[lang],
                  caption: item.caption[lang],
                  assetPath: item.path,
                  realm: activeRealm,
                  variant: 'card',
                  slotIndex: item.index,
                })
              }}
            >
              <planeGeometry args={[1.45, 1.82]} />
              <meshBasicMaterial map={tex} side={THREE.DoubleSide} transparent opacity={0.88} toneMapped={false} />
            </mesh>
          )
        })}
      </group>

      {/* Left-Side Borderless Editorial Identity */}
      {currentPos === 0 && (
        <Html position={[-4.2, 0.5, 1.2]} center transform={false} style={{ pointerEvents: 'auto' }}>
          <div className="spatial-info-veil w-[350px] sm:w-[440px] select-none space-y-4">
            <p className="borderless-eyebrow">
              POS 00 · {isDivine ? 'SUNLIT WELCOME COURTYARD' : 'OBSIDIAN WELCOME RUINS'}
            </p>
            <h1 className="borderless-heading text-3xl sm:text-4xl font-bold">
              Nephthya Anya
            </h1>
            <div className="hairline-rule w-48" />
            <p className="borderless-body text-sm sm:text-[15px]">
              {biodata?.intro.summary[lang] ??
                "Twilight's Shroud of The Endless Sky — Nephthya Anya, UVER ID 3rd Generation VTuber."}
            </p>
            <div className="flex items-center gap-7 pt-2">
              {(biodata?.stats ?? []).map((st) => (
                <div key={st.key}>
                  <div className="borderless-eyebrow text-[10px] opacity-85">{st.label[lang]}</div>
                  <div className="borderless-heading text-base font-semibold mt-0.5">{st.value[lang]}</div>
                </div>
              ))}
            </div>
            <p className="borderless-muted text-xs tracking-[0.2em] uppercase pt-2">
              {lang === 'id'
                ? '↓ Gulir ke bawah untuk menjelajahi ruang 3D'
                : '↓ Scroll down to glide through the 3D realm'}
            </p>
          </div>
        </Html>
      )}
    </StationFocusGroup>
  )
}
