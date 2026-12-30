import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { RefreshCw } from 'lucide-react'
import * as THREE from 'three'
import { useAppStore } from '../../../store/useAppStore'
import { getCostumeSpec, resolveImageSrc } from '../../../utils/AssetRegistry'
import { StationFocusGroup } from './StationFocusGroup'

/**
 * POS 02 — Lore & Hall of Costumes
 * Divine  : Solar Obelisk & Hall of Costumes
 * Twilight: Corrupted Obelisk & Hall of Costumes
 * - 3 Interactive 3D Lore Monoliths (Divine Origin, Split Persona, UVER ID 3rd Gen)
 * - Showcase of 5 Costumes with instant "Intip Sisi Lawan" (Quick-Peek Flip)
 */
export function Pos02ObeliskCostumes() {
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const currentPos = useAppStore((s) => s.currentPos)
  const lore = useAppStore((s) => s.data.lore)
  const selectedLoreId = useAppStore((s) => s.selectedLoreId)
  const setSelectedLoreId = useAppStore((s) => s.setSelectedLoreId)
  const flippedCostumes = useAppStore((s) => s.flippedCostumes)
  const toggleCostumeFlip = useAppStore((s) => s.toggleCostumeFlip)
  const setLightboxItem = useAppStore((s) => s.setLightboxItem)

  const obeliskRef = useRef<THREE.Group>(null)
  const isDivine = activeRealm === 'divine'

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    if (obeliskRef.current) {
      obeliskRef.current.rotation.y = Math.sin(t * 0.35) * 0.18
      obeliskRef.current.position.y = 0.6 + Math.sin(t * 0.9) * 0.22
    }
  })

  const monoliths = lore?.monoliths ?? []
  const costumes = lore?.costumes ?? []
  const activeMonolith = monoliths.find((m) => m.id === selectedLoreId) ?? monoliths[0]

  return (
    <StationFocusGroup index={2}>
      {/* Central Solar Obelisk (Divine) / Split Corrupted Obelisk (Twilight) */}
      <group ref={obeliskRef} position={[0, 0.6, -5.5]}>
        {isDivine ? (
          <>
            <mesh>
              <cylinderGeometry args={[0.65, 1.15, 10.5, 4]} />
              <meshStandardMaterial color="#F6D365" metalness={0.85} roughness={0.22} />
            </mesh>
            <mesh position={[0, 6.2, 0]}>
              <coneGeometry args={[0.65, 1.9, 4]} />
              <meshStandardMaterial
                color="#FFF8E8"
                emissive="#F6D365"
                emissiveIntensity={0.85}
                metalness={0.9}
                roughness={0.12}
              />
            </mesh>
          </>
        ) : (
          <>
            {/* Lower cracked half */}
            <mesh position={[-0.35, -2.4, 0]} rotation={[0, 0, 0.08]}>
              <cylinderGeometry args={[0.78, 1.15, 5.2, 4]} />
              <meshStandardMaterial color="#0E0A1A" metalness={0.8} roughness={0.25} />
            </mesh>
            {/* Upper floating fractured half */}
            <mesh position={[0.45, 3.1, 0.2]} rotation={[0.06, 0.25, -0.11]}>
              <cylinderGeometry args={[0.55, 0.82, 4.8, 4]} />
              <meshStandardMaterial
                color="#0A0714"
                emissive="#7B2CBF"
                emissiveIntensity={0.5}
                metalness={0.85}
                roughness={0.2}
              />
            </mesh>
            {/* Neon cyan & rose rift rings */}
            <mesh position={[0, 0.4, 0]} rotation={[Math.PI / 2.2, 0.2, 0]}>
              <torusGeometry args={[2.3, 0.04, 14, 64]} />
              <meshBasicMaterial color="#00F0FF" />
            </mesh>
            <mesh position={[0, 0.4, 0]} rotation={[Math.PI / 1.8, -0.35, 0]}>
              <torusGeometry args={[2.75, 0.03, 14, 64]} />
              <meshBasicMaterial color="#FF2A85" />
            </mesh>
          </>
        )}
      </group>

      {/* 3 Clickable 3D Monolith Pillars Flanking the Obelisk */}
      {[-5.4, 0, 5.4].map((x, idx) => {
        const m = monoliths[idx]
        const isSelected = m?.id === activeMonolith?.id
        return (
          <mesh
            key={idx}
            position={[x, -2.6, -2.8]}
            onClick={(e) => {
              e.stopPropagation()
              if (m) setSelectedLoreId(m.id)
            }}
          >
            <boxGeometry args={[1.1, isSelected ? 3.2 : 2.3, 0.5]} />
            <meshStandardMaterial
              color={isDivine ? '#FFF3E4' : '#120C22'}
              emissive={
                isSelected
                  ? isDivine
                    ? '#F6D365'
                    : '#00F0FF'
                  : isDivine
                    ? '#D4AF37'
                    : '#7B2CBF'
              }
              emissiveIntensity={isSelected ? 0.95 : 0.25}
              metalness={0.7}
              roughness={0.25}
            />
          </mesh>
        )
      })}

      {/* Borderless Lore & 5-Costume Showcase Overlay */}
      {currentPos === 2 && (
        <Html position={[0, 0.25, 1.0]} center transform={false} style={{ pointerEvents: 'auto' }}>
          <div className="w-[92vw] max-w-[1040px] select-none space-y-5">
            {/* Header + 3 Lore Monolith Tabs */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="borderless-eyebrow">
                  POS 02 · {isDivine ? 'SOLAR OBELISK & HALL OF COSTUMES' : 'CORRUPTED OBELISK & HALL OF COSTUMES'}
                </p>
                <h2 className="borderless-heading text-2xl sm:text-3xl font-bold mt-1">
                  {activeMonolith?.title[lang] ?? "Twilight's Shroud"}
                </h2>
              </div>

              <div className="flex items-center gap-5">
                {monoliths.map((m) => {
                  const active = m.id === activeMonolith?.id
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedLoreId(m.id)}
                      className={`text-left transition-opacity ${active ? 'opacity-100' : 'opacity-55 hover:opacity-90'}`}
                    >
                      <span className="borderless-eyebrow text-[10px] block">
                        {m.numeral}. {m.tag[lang]}
                      </span>
                      <span
                        className="block h-[1px] mt-1 transition-all"
                        style={{
                          width: active ? '100%' : '28%',
                          background: 'var(--realm-accent)',
                        }}
                      />
                    </button>
                  )
                })}
              </div>
            </div>

            {activeMonolith && (
              <p className="borderless-body text-xs sm:text-sm max-w-3xl">
                {activeMonolith.body[lang]}
              </p>
            )}

            <div className="hairline-rule w-full" />

            {/* 5 Transparent Costumes with Quick-Peek Flip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {costumes.map((pair) => {
                const isFlipped = Boolean(flippedCostumes[pair.id])
                const displayRealm = isFlipped ? (isDivine ? 'twilight' : 'divine') : activeRealm
                const side = displayRealm === 'divine' ? pair.divine : pair.twilight
                const spec = getCostumeSpec(displayRealm, pair.index)
                const imgSrc = resolveImageSrc(
                  side.path,
                  displayRealm,
                  'character',
                  side.name[lang],
                  side.tag[lang],
                  pair.index * 7
                )

                return (
                  <div
                    key={pair.id}
                    className="group relative flex flex-col items-center text-center"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxItem({
                          title: side.name[lang],
                          subtitle: side.tag[lang],
                          caption: side.description[lang],
                          assetPath: side.path,
                          realm: displayRealm,
                          variant: 'character',
                          slotIndex: pair.index,
                        })
                      }
                      className="w-full aspect-[2/3] flex items-center justify-center transition-transform duration-500 group-hover:scale-105"
                      style={{
                        transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                      }}
                    >
                      <img
                        src={imgSrc}
                        alt={spec.title}
                        className="h-full w-full object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.35)]"
                        style={{
                          transform: isFlipped ? 'scaleX(-1)' : 'none',
                        }}
                      />
                    </button>

                    <p className="borderless-eyebrow text-[9px] mt-1">{side.tag[lang]}</p>
                    <p className="borderless-heading text-xs font-semibold mt-0.5 line-clamp-1">
                      {side.name[lang]}
                    </p>

                    <button
                      type="button"
                      onClick={() => toggleCostumeFlip(pair.id)}
                      className="mt-1.5 inline-flex items-center gap-1 text-[10px] tracking-[0.16em] uppercase opacity-75 hover:opacity-100 transition-opacity"
                      style={{ color: 'var(--realm-accent)' }}
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>
                        {lang === 'id' ? 'Intip Sisi Lawan' : 'Quick-Peek Flip'}
                      </span>
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </Html>
      )}
    </StationFocusGroup>
  )
}
