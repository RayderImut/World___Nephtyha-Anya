import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { ArrowUpRight, Copy, Heart, Moon, Sun, Youtube } from 'lucide-react'
import * as THREE from 'three'
import { useAppStore } from '../../../store/useAppStore'
import { Pos07SkyRealms } from './Pos07SkyRealms'
import { StationFocusGroup } from './StationFocusGroup'

/**
 * POS 07 — Support, Socials & Credits
 * Divine  : The Offering Altar
 * Twilight: The Twilight Offering Altar
 * - Monumental Ankh Gate
 * - Trakteer CTA, YouTube Subscribe CTA, 6 Social Portals, Credits, Copy Business Email
 * - Instant Shortcut to Switch Realm (Divine <-> Twilight)
 * - Rocket Launch Ascent into 3D Danger Zone Vault & Floating 3D Rayder Imut Showcase
 */
export function Pos07OfferingAltar() {
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const currentPos = useAppStore((s) => s.currentPos)
  const pos07SkyView = useAppStore((s) => s.pos07SkyView)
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
      {/* High-Altitude 3D Sky Realms (y = +68): Danger Zone Vault & Floating Rayder Imut Showcase */}
      <Pos07SkyRealms />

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
      {currentPos === 7 && pos07SkyView === null && (
        <Html position={[0, 0.2, 1.1]} center transform={false} style={{ pointerEvents: 'auto' }}>
          <div className="spatial-info-veil w-[90vw] max-w-[980px] select-none space-y-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="borderless-eyebrow">
                  POS 07 · {isDivine ? 'THE OFFERING ALTAR' : 'THE TWILIGHT OFFERING ALTAR'}
                </p>
                <h2 className="borderless-heading text-2xl sm:text-3xl font-bold mt-1">
                  {isDivine
                    ? lang === 'id'
                      ? 'Persembahan untuk Sang Dewi yang Anggun'
                      : 'Offerings for the Graceful Goddess'
                    : lang === 'id'
                      ? 'Persembahan untuk Sang Dewi Terkorupsi'
                      : 'Tribute to the Corrupted Succubus'}
                </h2>
                <p className="borderless-body text-xs sm:text-sm mt-1.5 max-w-2xl">
                  {isDivine
                    ? lang === 'id'
                      ? 'Berikan dukungan hangat bagi Nephthya Anya dalam wujud Dewi Mesir yang anggun, menawan, dan penuh cahaya — setiap persembahanmu menghidupkan musik, obrolan santai, serta karya terbaiknya.'
                      : 'Offer your warm support to Nephthya Anya in her graceful, enchanting Egyptian Goddess form — every tribute illuminates her music, cozy chats, and golden sanctuary.'
                    : lang === 'id'
                      ? 'Berikan persembahan bagi sisi succubus dan Dewi Terkorupsi Nephthya Anya di bawah langit gerhana — setiap dukunganmu membangkitkan pesona berani, energi malam, dan keseruan tak terduga di dunia Twilight.'
                      : 'Offer a tribute to Nephthya Anya’s daring corrupted succubus form beneath the obsidian eclipse — fueling her bold charisma, midnight streams, and thrilling twilight energy.'}
                </p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                {/* 1. Trakteer — Living Heartbeat Icon + Hover Info Card */}
                <div className="group relative">
                  <a
                    id="pos07-trakteer-btn"
                    href={archive?.support.trakteerUrl ?? 'https://trakteer.id/nephthyaanya/gift'}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={lang === 'id' ? 'Dukung di Trakteer' : 'Support on Trakteer'}
                    className="editorial-cta p-2.5"
                  >
                    <Heart className="anim-heartbeat h-5 w-5 text-[#F43F5E] transition-colors" />
                  </a>
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute right-0 top-full mt-2.5 w-56 rounded-xl px-3.5 py-2.5 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 z-40 shadow-xl backdrop-blur-md"
                    style={{
                      background: isDivine
                        ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.94))'
                        : 'linear-gradient(145deg, rgba(16, 20, 38, 0.96), rgba(10, 12, 24, 0.94))',
                      border: isDivine
                        ? '1px solid rgba(244, 63, 94, 0.38)'
                        : '1px solid rgba(255, 77, 154, 0.42)',
                      color: isDivine ? '#2A1C13' : '#F8FAFF',
                    }}
                  >
                    <p className="font-display text-[10px] font-bold tracking-[0.2em] uppercase text-[#F43F5E]">
                      {lang === 'id' ? 'Trakteer · Dukungan' : 'Trakteer · Support'}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed opacity-90">
                      {lang === 'id'
                        ? 'Traktir & kirim dukungan langsung untuk karya dan stream Nephthya Anya.'
                        : 'Send direct treats & support for Nephthya Anya’s streams and creative projects.'}
                    </p>
                  </div>
                </div>

                {/* 2. YouTube — Animated Play Bounce Icon + Hover Info Card */}
                <div className="group relative">
                  <a
                    id="pos07-youtube-btn"
                    href={archive?.support.youtubeUrl ?? 'https://www.youtube.com/@nephthyaanya'}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={lang === 'id' ? 'Subscribe YouTube Nephthya Anya' : 'Subscribe to Nephthya Anya YouTube'}
                    className="editorial-cta p-2.5"
                  >
                    <Youtube className="anim-youtube h-5 w-5 text-[#EF4444] transition-colors" />
                  </a>
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute right-0 top-full mt-2.5 w-56 rounded-xl px-3.5 py-2.5 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 z-40 shadow-xl backdrop-blur-md"
                    style={{
                      background: isDivine
                        ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.94))'
                        : 'linear-gradient(145deg, rgba(16, 20, 38, 0.96), rgba(10, 12, 24, 0.94))',
                      border: isDivine
                        ? '1px solid rgba(239, 68, 68, 0.38)'
                        : '1px solid rgba(239, 68, 68, 0.44)',
                      color: isDivine ? '#2A1C13' : '#F8FAFF',
                    }}
                  >
                    <p className="font-display text-[10px] font-bold tracking-[0.2em] uppercase text-[#EF4444]">
                      {lang === 'id' ? 'YouTube · Subscribe' : 'YouTube · Subscribe'}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed opacity-90">
                      {lang === 'id'
                        ? 'Langganan channel resmi @nephthyaanya agar tidak ketinggalan live & cover terbaru.'
                        : 'Subscribe to @nephthyaanya so you never miss upcoming livestreams & covers.'}
                    </p>
                  </div>
                </div>

                {/* 3. Sun / Moon — Radiating Sun or Floating Moon Icon + Hover Info Card */}
                <div className="group relative">
                  <button
                    id="pos07-realm-switch-btn"
                    type="button"
                    onClick={triggerInstantRealmSwitch}
                    aria-label={
                      isDivine
                        ? lang === 'id'
                          ? 'Masuk Mode Twilight'
                          : 'Switch to Twilight Mode'
                        : lang === 'id'
                          ? 'Masuk Mode Divine'
                          : 'Switch to Divine Mode'
                    }
                    className="editorial-cta p-2.5"
                  >
                    {isDivine ? (
                      <Moon className="anim-moon h-5 w-5 text-[#6366F1]" />
                    ) : (
                      <Sun className="anim-sun h-5 w-5 text-[#F6D365]" />
                    )}
                  </button>
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute right-0 top-full mt-2.5 w-56 rounded-xl px-3.5 py-2.5 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 z-40 shadow-xl backdrop-blur-md"
                    style={{
                      background: isDivine
                        ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.96), rgba(252, 236, 198, 0.94))'
                        : 'linear-gradient(145deg, rgba(16, 20, 38, 0.96), rgba(10, 12, 24, 0.94))',
                      border: isDivine
                        ? '1px solid rgba(99, 102, 241, 0.42)'
                        : '1px solid rgba(246, 211, 101, 0.45)',
                      color: isDivine ? '#2A1C13' : '#F8FAFF',
                    }}
                  >
                    <p
                      className="font-display text-[10px] font-bold tracking-[0.2em] uppercase"
                      style={{ color: isDivine ? '#4F46E5' : '#F6D365' }}
                    >
                      {isDivine
                        ? lang === 'id'
                          ? 'Masuk Mode Twilight'
                          : 'Enter Twilight Mode'
                        : lang === 'id'
                          ? 'Masuk Mode Divine'
                          : 'Enter Divine Mode'}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed opacity-90">
                      {isDivine
                        ? lang === 'id'
                          ? 'Beralih ke dunia malam berbintang Obsidian Eclipse dan lanjutkan pos terakhirmu.'
                          : 'Cross into the starry Obsidian Eclipse realm and resume your last station.'
                        : lang === 'id'
                          ? 'Beralih ke kuil fajar emas Golden Dawn dan lanjutkan pos terakhirmu.'
                          : 'Cross into the Golden Dawn sunlit temple and resume your last station.'}
                    </p>
                  </div>
                </div>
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
                          onClick={() => useAppStore.getState().setPos07SkyView('rayder_showcase')}
                          className="borderless-body text-xs font-semibold hover:underline cursor-pointer"
                        >
                          {cr.name}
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
