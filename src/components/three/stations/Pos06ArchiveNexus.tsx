import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Check, Copy } from 'lucide-react'
import * as THREE from 'three'
import { useAppStore } from '../../../store/useAppStore'
import { StationFocusGroup } from './StationFocusGroup'

/**
 * POS 06 — Hashtags & Official Stream Rules
 * Divine  : Sacred Archive (Mummy's Nexus)
 * Twilight: Forbidden Archive (Mummy's Nexus)
 * - 6 Rotating 3D Hashtag Crystals with One-Click Copy + ToastNotification
 * - 5 Frameless Official UVER ID Stream Rule Tablets with instant EN / ID toggle
 */
export function Pos06ArchiveNexus() {
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const toggleLang = useAppStore((s) => s.toggleLang)
  const currentPos = useAppStore((s) => s.currentPos)
  const archive = useAppStore((s) => s.data.archive)
  const showToast = useAppStore((s) => s.showToast)

  const [copiedTag, setCopiedTag] = useState<string | null>(null)
  const crystalsRef = useRef<THREE.Group>(null)
  const isDivine = activeRealm === 'divine'

  const hashtags = archive?.hashtags ?? []
  const rules = archive?.rules ?? []

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    if (crystalsRef.current) {
      crystalsRef.current.children.forEach((child, idx) => {
        child.rotation.y = t * 0.55 + idx * 0.7
        child.position.y = Math.sin(t * 1.1 + idx * 1.1) * 0.35 + (idx % 2 === 0 ? 2.4 : -2.2)
      })
    }
  })

  const copyHashtag = async (tag: string) => {
    try {
      await navigator.clipboard.writeText(tag)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = tag
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopiedTag(tag)
    showToast(lang === 'id' ? `Tagar disalin: ${tag}` : `Copied hashtag: ${tag}`)
    window.setTimeout(() => setCopiedTag((c) => (c === tag ? null : c)), 1800)
  }

  return (
    <StationFocusGroup index={6}>
      {/* 6 Rotating 3D Hashtag Crystals */}
      <group ref={crystalsRef} position={[0, 0, -4.2]}>
        {hashtags.map((h, idx) => {
          const x = (idx - 2.5) * 2.9
          const isCopied = copiedTag === h.tag
          return (
            <mesh
              key={h.tag}
              position={[x, idx % 2 === 0 ? 2.4 : -2.2, -0.8]}
              onClick={(e) => {
                e.stopPropagation()
                void copyHashtag(h.tag)
              }}
            >
              <octahedronGeometry args={[0.72, 0]} />
              <meshStandardMaterial
                color={isDivine ? '#FFF3E4' : '#120C22'}
                emissive={
                  isCopied
                    ? '#3FE0D0'
                    : isDivine
                      ? '#D4AF37'
                      : idx % 2 === 0
                        ? '#00F0FF'
                        : '#FF2A85'
                }
                emissiveIntensity={isCopied ? 1.5 : 0.65}
                metalness={0.85}
                roughness={0.16}
              />
            </mesh>
          )
        })}
      </group>

      {/* Borderless Hashtag Crystals & Frameless UVER ID Rule Tablets */}
      {currentPos === 6 && (
        <Html position={[0, 0.25, 1.0]} center transform={false} style={{ pointerEvents: 'auto' }}>
          <div className="spatial-info-veil w-[90vw] max-w-[980px] select-none space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <p className="borderless-eyebrow">
                  POS 06 · {isDivine ? "SACRED ARCHIVE · MUMMY'S NEXUS" : "FORBIDDEN ARCHIVE · MUMMY'S NEXUS"}
                </p>
                <h2 className="borderless-heading text-2xl sm:text-3xl font-bold mt-1">
                  {lang === 'id' ? 'Tagar Resmi & Prasasti Aturan' : 'Official Hashtags & Stream Guidelines'}
                </h2>
              </div>

              <button
                type="button"
                onClick={toggleLang}
                className="editorial-cta text-xs self-start sm:self-auto"
              >
                {lang === 'id' ? 'Bahasa: ID → EN' : 'Language: EN → ID'}
              </button>
            </div>

            {/* 6 One-Click Copy Hashtag Crystals */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {hashtags.map((h) => {
                const active = copiedTag === h.tag
                return (
                  <button
                    key={h.tag}
                    type="button"
                    onClick={() => void copyHashtag(h.tag)}
                    className={`group text-left py-2 transition-transform hover:-translate-y-0.5 ${
                      !isDivine ? 'hover-micro-glitch' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="borderless-eyebrow text-[9px]">{h.label[lang]}</span>
                      {active ? (
                        <Check className="h-3 w-3" style={{ color: 'var(--realm-accent-2)' }} />
                      ) : (
                        <Copy className="h-3 w-3 opacity-60 group-hover:opacity-100" style={{ color: 'var(--realm-accent)' }} />
                      )}
                    </div>
                    <div className="borderless-heading text-sm font-bold mt-1">{h.tag}</div>
                    <div className="hairline-rule mt-1.5" />
                  </button>
                )
              })}
            </div>

            {/* 5 Official UVER ID Stream Guidelines (Frameless Tablet with Twilight Scanline) */}
            <div className={`pt-2 space-y-2.5 ${!isDivine ? 'twilight-scanline py-3 px-2' : ''}`}>
              <p className="borderless-eyebrow text-[10px]">
                {lang === 'id'
                  ? '5 PRASASTI ATURAN RESMI LIVE STREAM UVER ID'
                  : '5 OFFICIAL UVER ID LIVE STREAM GUIDELINES'}
              </p>
              <ol className="space-y-2">
                {rules.map((r) => (
                  <li key={r.index} className="flex items-baseline gap-3">
                    <span
                      className="font-display text-xs font-bold tracking-[0.2em] shrink-0"
                      style={{ color: 'var(--realm-accent)' }}
                    >
                      0{r.index}
                    </span>
                    <span className="borderless-body text-xs sm:text-sm">{r[lang]}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Html>
      )}
    </StationFocusGroup>
  )
}
