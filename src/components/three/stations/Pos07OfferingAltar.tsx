import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { ArrowUpRight, Copy, Heart, Moon, Sun, Youtube } from 'lucide-react'
import * as THREE from 'three'
import { useAppStore } from '../../../store/useAppStore'
import { StationFocusGroup } from './StationFocusGroup'

/**
 * POS 07 — Support, Socials & Credits
 * Divine  : The Offering Altar
 * Twilight: The Twilight Offering Altar
 * - Monumental Ankh Gate
 * - Trakteer CTA, YouTube Subscribe CTA, 6 Social Portals, Credits, Copy Business Email
 * - Instant Shortcut to Switch Realm (Divine <-> Twilight)
 */
export function Pos07OfferingAltar() {
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const currentPos = useAppStore((s) => s.currentPos)
  const archive = useAppStore((s) => s.data.archive)
  const showToast = useAppStore((s) => s.showToast)
  const triggerInstantRealmSwitch = useAppStore((s) => s.triggerInstantRealmSwitch)

  const ankhGateRef = useRef<THREE.Group>(null)
  const isDivine = activeRealm === 'divine'

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    if (ankhGateRef.current) {
      ankhGateRef.current.rotation.y = Math.sin(t * 0.35) * 0.14
    }
  })

  const copyBusinessEmail = async () => {
    const email = archive?.businessEmail ?? 'uverid.official@gmail.com'
    try {
      await navigator.clipboard.writeText(email)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = email
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    showToast(lang === 'id' ? `Email bisnis disalin: ${email}` : `Business email copied: ${email}`)
  }

  return (
    <StationFocusGroup index={7}>
      {/* Monumental Offering Ankh Gate (Right Flank Framing) */}
      <group ref={ankhGateRef} position={[5.2, 0.4, -4.8]} rotation={[0, -0.22, 0]}>
        <mesh position={[0, 2.5, 0]}>
          <torusGeometry args={[2.1, 0.14, 18, 64]} />
          <meshStandardMaterial
            color={isDivine ? '#F6D365' : '#00F0FF'}
            emissive={isDivine ? '#D4AF37' : '#00F0FF'}
            emissiveIntensity={0.85}
            metalness={0.88}
            roughness={0.18}
          />
        </mesh>
        <mesh position={[0, -1.6, 0]}>
          <cylinderGeometry args={[0.16, 0.22, 5.8, 16]} />
          <meshStandardMaterial
            color={isDivine ? '#FFF3E4' : '#0E0A1A'}
            emissive={isDivine ? '#D4AF37' : '#FF2A85'}
            emissiveIntensity={0.55}
            metalness={0.85}
            roughness={0.2}
          />
        </mesh>
        <mesh position={[0, 0.2, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 4.8, 16]} />
          <meshStandardMaterial
            color={isDivine ? '#3FE0D0' : '#FF2A85'}
            emissive={isDivine ? '#3FE0D0' : '#FF2A85'}
            emissiveIntensity={0.75}
            metalness={0.82}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Borderless Offering Altar, 6 Social Portals, Credits & Realm Switch */}
      {currentPos === 7 && (
        <Html position={[0, 0.2, 1.1]} center transform={false} style={{ pointerEvents: 'auto' }}>
          <div className="spatial-info-veil w-[90vw] max-w-[980px] select-none space-y-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="borderless-eyebrow">
                  POS 07 · {isDivine ? 'THE OFFERING ALTAR' : 'THE TWILIGHT OFFERING ALTAR'}
                </p>
                <h2 className="borderless-heading text-2xl sm:text-3xl font-bold mt-1">
                  {archive?.support.title[lang] ?? 'Treat the Goddess on Trakteer'}
                </h2>
                <p className="borderless-body text-xs sm:text-sm mt-1.5 max-w-2xl">
                  {archive?.support.description[lang]}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5 shrink-0">
                <a
                  href={archive?.support.trakteerUrl ?? 'https://trakteer.id/nephthyaanya/gift'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="editorial-cta"
                >
                  <Heart className="h-3.5 w-3.5" />
                  <span>Trakteer</span>
                </a>
                <a
                  href={archive?.support.youtubeUrl ?? 'https://www.youtube.com/@nephthyaanya'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="editorial-cta"
                >
                  <Youtube className="h-3.5 w-3.5" />
                  <span>Subscribe</span>
                </a>
                <button
                  type="button"
                  onClick={triggerInstantRealmSwitch}
                  className="editorial-cta"
                >
                  {isDivine ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                  <span>
                    {isDivine
                      ? lang === 'id'
                        ? 'Masuk Mode Twilight'
                        : 'Switch to Twilight'
                      : lang === 'id'
                        ? 'Masuk Mode Divine'
                        : 'Switch to Divine'}
                  </span>
                </button>
              </div>
            </div>

            <div className="hairline-rule w-full" />

            {/* 6 Social Media Portals */}
            <div>
              <p className="borderless-eyebrow text-[10px] mb-2.5">
                {lang === 'id' ? '6 PORTAL SOSIAL MEDIA RESMI' : '6 OFFICIAL SOCIAL PORTALS'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {(archive?.socials ?? []).map((soc) => (
                  <a
                    key={soc.id}
                    href={soc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`group block py-1.5 transition-transform hover:-translate-y-0.5 ${
                      !isDivine ? 'hover-micro-glitch' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="borderless-heading text-xs font-bold">{soc.name}</span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100"
                        style={{ color: 'var(--realm-accent)' }}
                      />
                    </div>
                    <div className="borderless-muted text-[11px] mt-0.5">{soc.handle}</div>
                    <div className="hairline-rule mt-1.5" />
                  </a>
                ))}
              </div>
            </div>

            {/* Credits & One-Click Copy Business Email */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pt-1">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
                {(archive?.credits ?? []).map((cr, idx) => {
                  const isRayder = cr.name.toLowerCase().includes('rayder')
                  return (
                    <div key={idx}>
                      <div className="borderless-eyebrow text-[9px]">{cr.role[lang]}</div>
                      {isRayder ? (
                        <button
                          id="pos07-rayder-portfolio-btn"
                          type="button"
                          onClick={() => useAppStore.getState().setPortfolioOpen(true)}
                          className="borderless-body text-xs font-semibold underline decoration-dotted underline-offset-4 hover:opacity-100 opacity-95 cursor-pointer"
                          style={{ color: 'var(--realm-accent)' }}
                        >
                          {cr.name} ↗
                        </button>
                      ) : cr.url ? (
                        <a
                          href={cr.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="borderless-body text-xs font-semibold hover:underline"
                        >
                          {cr.name}
                        </a>
                      ) : (
                        <div className="borderless-body text-xs font-semibold">{cr.name}</div>
                      )}
                    </div>
                  )
                })}
              </div>

              <button
                type="button"
                onClick={() => void copyBusinessEmail()}
                className="editorial-cta text-xs self-start lg:self-auto"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{archive?.businessEmail ?? 'uverid.official@gmail.com'}</span>
              </button>
            </div>

            <p className="borderless-muted text-[11px] tracking-[0.18em] uppercase">
              {lang === 'id'
                ? '↓ Terus gulir melewati Pos 07 untuk putaran 180° kembali mulus ke Pos 00'
                : '↓ Keep scrolling past Pos 07 for a 180° seamless loop back to Pos 00'}
            </p>
          </div>
        </Html>
      )}
    </StationFocusGroup>
  )
}
