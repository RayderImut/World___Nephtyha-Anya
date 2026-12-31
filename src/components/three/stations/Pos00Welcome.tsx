import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { resolvePublicPath, useAppStore } from '../../../store/useAppStore'
import { REALM_ASSETS, resolveTexture } from '../../../utils/AssetRegistry'
import { CharacterDepthPlane } from '../CharacterDepthPlane'
import { StationFocusGroup } from './StationFocusGroup'

interface Pos00ModelsManifest {
  divine: string[]
  twilight: string[]
}

/**
 * POS 00 — Welcome Landing
 * Divine  : Sunlit Welcome Courtyard (streams 24 Divine Model photos from model.zip)
 * Twilight: Obsidian Welcome Ruins (streams 15 Twilight Model photos from model.zip)
 */
export function Pos00Welcome() {
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const currentPos = useAppStore((s) => s.currentPos)
  const biodata = useAppStore((s) => s.data.biodata)
  const setLightboxItem = useAppStore((s) => s.setLightboxItem)

  const [modelsManifest, setModelsManifest] = useState<Pos00ModelsManifest | null>(null)
  const cardRefs = useRef<Array<THREE.Mesh | null>>([])
  const isDivine = activeRealm === 'divine'
  const spec = REALM_ASSETS[activeRealm].pos00_welcome

  useEffect(() => {
    let active = true
    fetch(resolvePublicPath('data/pos00_models.json'))
      .then((r) => (r.ok ? r.json() : null))
      .then((d: Pos00ModelsManifest | null) => {
        if (active && d) setModelsManifest(d)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const streamItems = useMemo(() => {
    const paths = modelsManifest?.[activeRealm] ?? []
    return paths.map((path, idx) => ({
      id: `${activeRealm}-model-${idx + 1}`,
      index: idx + 1,
      path,
      title: {
        en: isDivine ? `Divine Model Showcase #${idx + 1}` : `Twilight Model Showcase #${idx + 1}`,
        id: isDivine ? `Model Divine #${idx + 1}` : `Model Twilight #${idx + 1}`,
      },
      subtitle: {
        en: isDivine ? 'DIVINE MODEL · POS 00' : 'TWILIGHT MODEL · POS 00',
        id: isDivine ? 'MODEL DIVINE · POS 00' : 'MODEL TWILIGHT · POS 00',
      },
      caption: {
        en: isDivine
          ? 'Radiant Divine model portrait featured on Nephthya Anya’s welcome courtyard.'
          : 'Obsidian Twilight model portrait featured on Nephthya Anya’s welcome ruins.',
        id: isDivine
          ? 'Potret model Mode Divine yang menghiasi beranda dunia Nephthya Anya.'
          : 'Potret model Mode Twilight yang menghiasi beranda dunia Nephthya Anya.',
      },
    }))
  }, [modelsManifest, activeRealm, isDivine])

  const streamTextures = useMemo(
    () =>
      streamItems.map((item) =>
        resolveTexture(item.path, activeRealm, 'card', item.title.en, item.subtitle.en, item.index)
      ),
    [streamItems, activeRealm]
  )

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const spacing = 2.65
    const totalWidth = Math.max(streamItems.length, 1) * spacing
    const halfSpan = totalWidth * 0.5
    for (let i = 0; i < streamItems.length; i++) {
      const mesh = cardRefs.current[i]
      if (!mesh) continue
      mesh.position.x -= dt * 1.15
      if (mesh.position.x < -halfSpan) {
        mesh.position.x += totalWidth
      }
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

      {/* Right-to-Left Moving Model Photo Stream strictly BEHIND the Right-Side Main Character (z = -3.8 < 0.8) */}
      <group position={[0, 0.35, -3.8]}>
        {streamItems.map((item, idx) => {
          const spacing = 2.65
          const halfSpan = (streamItems.length * spacing) * 0.5
          const startX = -halfSpan + idx * spacing
          const yOffset = Math.sin(idx * 1.15) * 0.55
          return (
            <mesh
              key={item.id}
              ref={(el) => {
                cardRefs.current[idx] = el
              }}
              position={[startX, yOffset, (idx % 3) * -0.45]}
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
              <planeGeometry args={[1.65, 2.08]} />
              <meshBasicMaterial
                map={streamTextures[idx]}
                side={THREE.DoubleSide}
                transparent
                opacity={0.94}
                toneMapped={false}
                fog={false}
              />
            </mesh>
          )
        })}
      </group>

      {/* Large Welcoming 2.5D Transparent Character (~1.25x Larger than Info Box, Clickable for Scroll-Zoom Lightbox) */}
      <CharacterDepthPlane
        assetPath={spec.path}
        realm={activeRealm}
        title={spec.title}
        subtitle={spec.subtitle}
        width={6.1}
        height={8.4}
        position={[3.45, 0.25, 0.8]}
        rotation={[0, -0.18, 0]}
        anchorY={spec.anchorY}
        scale={spec.scale}
        parallaxStrength={0.22}
        breathingAmplitude={0.06}
        onClick={() =>
          setLightboxItem({
            title: isDivine
              ? lang === 'id'
                ? 'Nephthya Anya — Mode Divine'
                : 'Nephthya Anya — Divine Mode'
              : lang === 'id'
                ? 'Nephthya Anya — Mode Twilight'
                : 'Nephthya Anya — Twilight Mode',
            subtitle: isDivine
              ? 'POS 00 · SUNLIT WELCOME COURTYARD'
              : 'POS 00 · OBSIDIAN WELCOME RUINS',
            caption: isDivine
              ? lang === 'id'
                ? 'Wujud agung sang Dewi Mesir Nephthys dalam balutan gaun putih-emas di beranda Mode Divine.'
                : 'The radiant Egyptian Goddess Nephthys in pearl-white and gold regalia at the Divine welcome courtyard.'
              : lang === 'id'
                ? 'Sisi corrupted berani Nephthya Anya dalam balutan obsidian-ungu di beranda Mode Twilight.'
                : 'The bold corrupted side of Nephthya Anya in obsidian-violet regalia at the Twilight welcome ruins.',
            assetPath: spec.path,
            realm: activeRealm,
            variant: 'character',
            slotIndex: 0,
          })
        }
      />

      {/* Left-Side Borderless Editorial Identity — Distinct Divine (Goddess) vs Twilight (Corrupted Succubus) */}
      {currentPos === 0 && (
        <Html position={[-4.0, 0.5, 1.2]} center transform={false} style={{ pointerEvents: 'auto' }}>
          <div className="spatial-info-veil w-[390px] sm:w-[520px] select-none space-y-4">
            <p className="borderless-eyebrow">
              POS 00 · {isDivine ? 'SUNLIT WELCOME COURTYARD' : 'OBSIDIAN WELCOME RUINS'}
            </p>
            <h1 className="borderless-heading text-3xl sm:text-4xl font-bold">
              Nephthya Anya
            </h1>
            <div className="hairline-rule w-52" />
            <p className="borderless-body text-sm sm:text-[15px] leading-relaxed">
              {isDivine
                ? lang === 'id'
                  ? 'Nephthya Anya dalam wujud Dewi Mesir yang anggun dan elegan — penjaga fajar keemasan dari UVER ID Generasi ke-3 yang memancarkan kehangatan, kelembutan, dan pesona surgawi bersama para Mummy.'
                  : 'Nephthya Anya in her graceful, elegant Egyptian Goddess form — guardian of the golden dawn from UVER ID 3rd Generation, radiating celestial warmth, poise, and serenity for the Mummy community.'
                : lang === 'id'
                  ? 'Nephthya Anya dalam wujud Succubus yang terkorupsi di balik gerhana obsidian — sisi gelap yang memikat, berani, dan penuh misteri dari UVER ID Generasi ke-3 di bawah langit malam berbintang.'
                  : 'Nephthya Anya in her corrupted Succubus form beneath the obsidian eclipse — an alluring, daring, and mysterious dark persona from UVER ID 3rd Generation ruling the starry twilight.'}
            </p>
            <div className="flex items-center gap-8 pt-2">
              {(biodata?.stats ?? [])
                .filter((st) => st.key !== 'languages')
                .map((st) => (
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
