import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Bug, CloudRain, Croissant, Palette, ShieldAlert, Sparkles, Sun, VolumeX } from 'lucide-react'
import * as THREE from 'three'
import { useAppStore } from '../../../store/useAppStore'
import { REALM_ASSETS, resolveImageSrc } from '../../../utils/AssetRegistry'
import { StationFocusGroup } from './StationFocusGroup'

function PrefIcon({ name }: { name: string }) {
  const cls = 'h-3.5 w-3.5 shrink-0'
  switch (name) {
    case 'sparkles':
      return <Sparkles className={cls} />
    case 'palette':
      return <Palette className={cls} />
    case 'cloud-rain':
      return <CloudRain className={cls} />
    case 'croissant':
      return <Croissant className={cls} />
    case 'bug':
      return <Bug className={cls} />
    case 'sun':
      return <Sun className={cls} />
    case 'shield-alert':
      return <ShieldAlert className={cls} />
    default:
      return <VolumeX className={cls} />
  }
}

/**
 * POS 01 — Profile & Biodata
 * Divine  : Pastel Sanctuary (Marble-gold sunlit pavilion + Likes spotlight)
 * Twilight: Fractured Mirror Hall (Neon cyan/rose shards + micro-glitch + Dislikes spotlight)
 */
export function Pos01Sanctuary() {
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const currentPos = useAppStore((s) => s.currentPos)
  const biodata = useAppStore((s) => s.data.biodata)
  const setLightboxItem = useAppStore((s) => s.setLightboxItem)
  const isDivine = activeRealm === 'divine'

  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })
  const [hoveredShard, setHoveredShard] = useState<number | null>(null)
  const shardsRef = useRef<THREE.Group>(null)

  const spec = REALM_ASSETS[activeRealm].pos01_card
  const portraitSrc = useMemo(
    () => resolveImageSrc(spec.path, activeRealm, 'character', spec.title, spec.subtitle, 11),
    [spec, activeRealm]
  )

  const shardConfigs = useMemo(
    () => [
      { pos: [-7.5, 2.2, -1.5] as [number, number, number], rot: [0.2, 0.4, 0.15] as [number, number, number] },
      { pos: [7.8, 1.8, -2.0] as [number, number, number], rot: [-0.15, -0.5, -0.18] as [number, number, number] },
      { pos: [-6.8, -2.1, 0.5] as [number, number, number], rot: [0.1, 0.3, -0.22] as [number, number, number] },
      { pos: [7.2, -2.0, 0.2] as [number, number, number], rot: [-0.2, -0.35, 0.16] as [number, number, number] },
    ],
    []
  )

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    if (shardsRef.current) {
      shardsRef.current.children.forEach((child, idx) => {
        child.position.y = shardConfigs[idx].pos[1] + Math.sin(t * 1.2 + idx * 1.6) * 0.28
        if (!isDivine && hoveredShard === idx) {
          child.position.x = shardConfigs[idx].pos[0] + (Math.random() - 0.5) * 0.14
        } else {
          child.position.x = shardConfigs[idx].pos[0]
        }
      })
    }
  })

  const handleCardMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5
    setTilt({ rx: -py * 16, ry: px * 18 })
  }

  const personaList = isDivine ? (biodata?.likes ?? []) : (biodata?.dislikes ?? [])

  return (
    <StationFocusGroup index={1}>
      {/* Sanctuary Pavilion Arch (Divine) / Fractured Mirror Shards (Twilight) */}
      <mesh position={[0, 0, -4.5]}>
        <torusGeometry args={[6.8, 0.08, 16, 72]} />
        <meshStandardMaterial
          color={isDivine ? '#D4AF37' : '#00F0FF'}
          emissive={isDivine ? '#F6D365' : '#00F0FF'}
          emissiveIntensity={0.65}
          metalness={0.85}
          roughness={0.2}
        />
      </mesh>

      <group ref={shardsRef}>
        {shardConfigs.map((sh, idx) => (
          <mesh
            key={idx}
            position={sh.pos}
            rotation={sh.rot}
            onPointerOver={() => setHoveredShard(idx)}
            onPointerOut={() => setHoveredShard(null)}
          >
            {isDivine ? (
              <cylinderGeometry args={[0.38, 0.44, 4.8, 12]} />
            ) : (
              <octahedronGeometry args={[1.25, 0]} />
            )}
            <meshStandardMaterial
              color={isDivine ? '#FFF8F2' : '#120C24'}
              emissive={isDivine ? '#D4AF37' : idx % 2 === 0 ? '#00F0FF' : '#FF2A85'}
              emissiveIntensity={hoveredShard === idx ? 1.15 : 0.35}
              metalness={0.8}
              roughness={0.2}
            />
          </mesh>
        ))}
      </group>

      {currentPos === 1 && (
        <Html position={[0, 0.2, 0.8]} center transform={false} style={{ pointerEvents: 'auto' }}>
          <div className="flex flex-col lg:flex-row items-center gap-8 w-[90vw] max-w-[960px] select-none">
            {/* Glassmorphism 3D-Tilt Portrait Card Holder (Clickable -> Scroll-Zoom Lightbox) */}
            <div
              role="button"
              tabIndex={0}
              onClick={() =>
                setLightboxItem({
                  title: isDivine
                    ? lang === 'id'
                      ? 'Profil Nephthya Anya — Mode Divine'
                      : 'Nephthya Anya Profile — Divine Mode'
                    : lang === 'id'
                      ? 'Profil Nephthya Anya — Mode Twilight'
                      : 'Nephthya Anya Profile — Twilight Mode',
                  subtitle: isDivine
                    ? 'POS 01 · DIVINE PERSONA · PASTEL SANCTUARY'
                    : 'POS 01 · TWILIGHT PERSONA · FRACTURED MIRROR HALL',
                  caption: isDivine
                    ? lang === 'id'
                      ? 'Sisi hangat, ceria, dan elegan sang Dewi Nephthys yang menyukai obrolan santai, menggambar, dan musik lembut bersama para Mummy.'
                      : 'The warm, radiant, and cheerful side of Goddess Nephthys who enjoys cozy chats, drawing, and gentle music with her Mummies.'
                    : lang === 'id'
                      ? 'Sisi corrupted berani, tajam, dan penuh karisma gerhana Nephthya Anya di bawah naungan langit malam Mode Twilight.'
                      : 'The bold, daring corrupted side of Nephthya Anya radiating eclipse charisma beneath the moonlit Twilight realm.',
                  assetPath: spec.path,
                  realm: activeRealm,
                  variant: 'character',
                  slotIndex: 11,
                })
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  e.currentTarget.click()
                }
              }}
              className={`sanctuary-card-holder relative w-[240px] sm:w-[270px] shrink-0 rounded-2xl p-3 cursor-pointer ${
                !isDivine ? 'hover-micro-glitch' : ''
              }`}
              onPointerMove={handleCardMove}
              onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
              style={{
                transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
            >
              <img
                src={portraitSrc}
                alt={spec.title}
                className="w-full aspect-[4/5] object-contain rounded-xl"
              />
              <div className="mt-2 text-center">
                <p className="borderless-eyebrow text-[10px]">
                  {isDivine ? 'DIVINE PERSONA · WINK V' : 'TWILIGHT PERSONA · CORRUPTED'}
                </p>
                <p className="borderless-heading text-sm mt-0.5">Nephthya Anya</p>
              </div>
            </div>

            {/* Right: 8 Floating Biodata Fields + Likes/Dislikes Spotlight */}
            <div className="spatial-info-veil flex-1 space-y-4">
              <div>
                <p className="borderless-eyebrow">
                  POS 01 · {isDivine ? 'PASTEL SANCTUARY' : 'FRACTURED MIRROR HALL'}
                </p>
                <h2 className="borderless-heading text-2xl sm:text-3xl font-bold mt-1">
                  {biodata?.intro.greeting[lang] ?? "Hello, I'm Nephthya Anya."}
                </h2>
                <p className="borderless-body text-xs sm:text-sm mt-2 max-w-xl">
                  {biodata?.intro.bio[lang]}
                </p>
              </div>

              <div className="hairline-rule w-full" />

              {/* 8 Borderless Biodata Points */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-5 gap-y-3">
                {(biodata?.fields ?? []).map((f) => (
                  <div key={f.id}>
                    <div className="borderless-eyebrow text-[9px] opacity-85">{f.label[lang]}</div>
                    <div className="borderless-body text-xs sm:text-sm font-semibold mt-0.5">
                      {f.value[lang]}
                    </div>
                  </div>
                ))}
              </div>

              <div className="hairline-rule w-full" />

              {/* Persona Spotlight: Likes (Divine) vs Dislikes (Twilight) */}
              <div>
                <p className="borderless-eyebrow text-[10px] mb-2">
                  {isDivine
                    ? lang === 'id'
                      ? 'SOROTAN DIVINE · HAL YANG DISUKAI'
                      : 'DIVINE SPOTLIGHT · LIKES'
                    : lang === 'id'
                      ? 'SOROTAN TWILIGHT · HAL YANG TIDAK DISUKAI'
                      : 'TWILIGHT SPOTLIGHT · DISLIKES'}
                </p>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {personaList.map((item, idx) => (
                    <div
                      key={idx}
                      className={`inline-flex items-center gap-1.5 borderless-body text-xs sm:text-sm ${
                        !isDivine ? 'hover-micro-glitch' : ''
                      }`}
                    >
                      <span style={{ color: 'var(--realm-accent)' }}>
                        <PrefIcon name={item.icon} />
                      </span>
                      <span>{item[lang]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Html>
      )}
    </StationFocusGroup>
  )
}
