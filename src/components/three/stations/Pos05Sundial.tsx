import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useAppStore } from '../../../store/useAppStore'
import {
  computeNextStreamCountdown,
  convertWibSlotTime,
  TIMEZONE_LIST,
} from '../../../utils/TimezoneUtils'
import { StationFocusGroup } from './StationFocusGroup'

type TimezoneKey = (typeof TIMEZONE_LIST)[number]

const TIMEZONE_INFO: Record<TimezoneKey, { id: string; en: string }> = {
  WIB: {
    id: 'Waktu Indonesia Barat (UTC+7 · Sumatra, Jawa, Kalbar/Kalteng)',
    en: 'Western Indonesia Time (UTC+7 · Sumatra, Java)',
  },
  WITA: {
    id: 'Waktu Indonesia Tengah (UTC+8 · Bali, Kalimantan, Sulawesi)',
    en: 'Central Indonesia Time (UTC+8 · Bali, Kalimantan, Sulawesi)',
  },
  WIT: {
    id: 'Waktu Indonesia Timur (UTC+9 · Maluku & Papua)',
    en: 'Eastern Indonesia Time (UTC+9 · Maluku & Papua)',
  },
  UTC: {
    id: 'Waktu Universal Terkoordinasi (UTC+0 · Standar Dunia)',
    en: 'Coordinated Universal Time (UTC+0 · Global Standard)',
  },
}

/**
 * POS 05 — Stream Schedule Observatory
 * Divine  : Chronos Sundial (Giant golden sandstone sundial with live local-time gnomon shadow)
 * Twilight: Eclipse Sundial (Obsidian eclipse observatory with glowing cyan active-day orbit)
 */
export function Pos05Sundial() {
  const activeRealm = useAppStore((s) => s.activeRealm)
  const lang = useAppStore((s) => s.lang)
  const currentPos = useAppStore((s) => s.currentPos)
  const timezone = useAppStore((s) => s.timezone)
  const setTimezone = useAppStore((s) => s.setTimezone)
  const schedule = useAppStore((s) => s.data.schedule)

  const [now, setNow] = useState(() => new Date())
  const [hoveredTz, setHoveredTz] = useState<TimezoneKey | null>(null)
  const sundialRingRef = useRef<THREE.Mesh>(null)
  const gnomonShadowRef = useRef<THREE.Mesh>(null)

  const isDivine = activeRealm === 'divine'

  useEffect(() => {
    setHoveredTz(null)
  }, [activeRealm, currentPos])

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const slots = useMemo(() => schedule?.slots ?? [], [schedule])
  const countdown = useMemo(() => computeNextStreamCountdown(slots, now), [slots, now])

  useFrame((state) => {
    const elapsed = state.clock.getElapsedTime()
    if (sundialRingRef.current) {
      sundialRingRef.current.rotation.z = elapsed * 0.08
    }
    if (gnomonShadowRef.current) {
      // Smooth local-hour gnomon shadow angle
      const hourAngle = (countdown.wibHourDecimal / 24) * Math.PI * 2
      gnomonShadowRef.current.rotation.z = -hourAngle
    }
  })

  return (
    <StationFocusGroup index={5}>
      {/* Giant 3D Solar / Eclipse Sundial */}
      <group position={[0, -2.5, -4.5]} rotation={[-Math.PI / 2.6, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[6.8, 7.2, 0.36, 64]} />
          <meshStandardMaterial
            color={isDivine ? '#F7E7CE' : '#0B0816'}
            emissive={isDivine ? '#D4AF37' : '#7B2CBF'}
            emissiveIntensity={0.18}
            metalness={isDivine ? 0.45 : 0.82}
            roughness={0.3}
          />
        </mesh>

        {/* Engraved Orbital Ring */}
        <mesh ref={sundialRingRef} position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[6.2, 0.07, 16, 72]} />
          <meshStandardMaterial
            color={isDivine ? '#D4AF37' : '#00F0FF'}
            emissive={isDivine ? '#F6D365' : '#00F0FF'}
            emissiveIntensity={0.95}
            metalness={0.9}
            roughness={0.15}
          />
        </mesh>

        {/* Central Gnomon Fin */}
        <mesh position={[0, 1.8, 0]}>
          <coneGeometry args={[0.35, 3.4, 4]} />
          <meshStandardMaterial
            color={isDivine ? '#F6D365' : '#FF2A85'}
            emissive={isDivine ? '#D4AF37' : '#FF2A85'}
            emissiveIntensity={0.75}
            metalness={0.85}
            roughness={0.2}
          />
        </mesh>

        {/* Live Local-Time Gnomon Shadow Needle */}
        <mesh ref={gnomonShadowRef} position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.16, 5.6]} />
          <meshBasicMaterial
            color={isDivine ? '#8C6D46' : '#00F0FF'}
            transparent
            opacity={isDivine ? 0.52 : 0.85}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Borderless Observatory Schedule Overlay */}
      {currentPos === 5 && (
        <Html position={[0, 0.65, 1.0]} center transform={false} style={{ pointerEvents: 'auto' }}>
          <div className="spatial-info-veil w-[94vw] max-w-[1180px] select-none space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="borderless-eyebrow">
                  POS 05 · {isDivine ? 'CHRONOS SUNDIAL OBSERVATORY' : 'ECLIPSE SUNDIAL OBSERVATORY'}
                </p>
                <h2 className="borderless-heading text-2xl sm:text-4xl font-bold mt-1">
                  {lang === 'id' ? 'Ritme Jadwal Mingguan' : 'Weekly Stream Rhythm'}
                </h2>
              </div>

              {/* Real-Time Timezone Switcher: WIB · WITA · WIT · UTC with Hover Info Tooltips */}
              <div className="relative flex items-center gap-3">
                {TIMEZONE_LIST.map((tz) => {
                  const active = timezone === tz
                  const isHovered = hoveredTz === tz
                  return (
                    <div
                      key={tz}
                      className="relative"
                      onMouseEnter={() => setHoveredTz(tz)}
                      onMouseLeave={() => setHoveredTz((prev) => (prev === tz ? null : prev))}
                    >
                      <button
                        type="button"
                        onClick={() => setTimezone(tz)}
                        onBlur={() => setHoveredTz((prev) => (prev === tz ? null : prev))}
                        className={`text-xs tracking-[0.22em] uppercase transition-all pb-1 ${
                          active ? 'opacity-100 font-bold' : 'opacity-60 hover:opacity-100'
                        }`}
                        style={{
                          color: active || isHovered ? 'var(--realm-accent)' : 'var(--realm-ink)',
                          borderBottom: active ? '1px solid var(--realm-accent)' : '1px solid transparent',
                        }}
                      >
                        {tz}
                      </button>

                      {isHovered && (
                        <div
                          role="tooltip"
                          className="pointer-events-none absolute right-0 bottom-full mb-2.5 w-60 rounded-xl px-3.5 py-2.5 shadow-xl backdrop-blur-md z-30"
                          style={{
                            background: isDivine
                              ? 'linear-gradient(145deg, rgba(255, 250, 236, 0.97), rgba(252, 236, 198, 0.95))'
                              : 'linear-gradient(145deg, rgba(16, 20, 38, 0.97), rgba(10, 12, 24, 0.95))',
                            border: isDivine
                              ? '1px solid rgba(184, 131, 20, 0.45)'
                              : '1px solid rgba(92, 238, 255, 0.42)',
                            color: isDivine ? '#2A1C13' : '#F8FAFF',
                          }}
                        >
                          <p
                            className="font-display text-[10px] font-bold tracking-[0.22em] uppercase"
                            style={{ color: isDivine ? '#9A6B12' : '#5CEEFF' }}
                          >
                            {tz}
                          </p>
                          <p
                            className="mt-1 text-[11px] leading-snug"
                            style={{ color: isDivine ? '#4E3624' : '#CFD7EC' }}
                          >
                            {TIMEZONE_INFO[tz][lang]}
                          </p>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Live / Next Stream Countdown Banner (Borderless) */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <div className="inline-flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full animate-pulse"
                  style={{
                    background: countdown.isLiveNow
                      ? '#FF2A85'
                      : isDivine
                        ? '#D4AF37'
                        : '#00F0FF',
                  }}
                />
                <span className="borderless-eyebrow text-[11px]">
                  {countdown.isLiveNow
                    ? lang === 'id'
                      ? 'SEDANG LIVE SEKARANG'
                      : 'LIVE WINDOW ACTIVE'
                    : lang === 'id'
                      ? 'HITUNG MUNDUR STREAM BERIKUTNYA'
                      : 'NEXT STREAM COUNTDOWN'}
                </span>
              </div>

              {!countdown.isLiveNow && countdown.nextSlot && (
                <div className="borderless-heading text-base sm:text-lg font-semibold tracking-[0.18em]">
                  {countdown.days}d · {String(countdown.hours).padStart(2, '0')}h :{' '}
                  {String(countdown.minutes).padStart(2, '0')}m :{' '}
                  {String(countdown.seconds).padStart(2, '0')}s
                </div>
              )}

              {countdown.nextSlot && (
                <span className="borderless-muted text-xs">
                  {countdown.nextSlot.title[lang]}
                </span>
              )}
            </div>

            <div className="hairline-rule w-full" />

            {/* 4-Day Weekly Slots — Wide & Spacious Day Separation */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-10 lg:gap-x-14 gap-y-8 py-2">
              {slots.map((slot) => {
                const converted = convertWibSlotTime(slot, timezone, lang)
                const isNext = countdown.nextSlot?.id === slot.id
                return (
                  <div
                    key={slot.id}
                    className={`space-y-2.5 transition-opacity ${isNext ? 'opacity-100' : 'opacity-88'}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="borderless-eyebrow text-[11px]">
                        {converted.dayLabel}
                      </span>
                      <span
                        className="text-[10px] tracking-[0.18em] uppercase font-semibold"
                        style={{ color: isNext ? 'var(--realm-accent-2)' : 'var(--realm-accent)' }}
                      >
                        {slot.type[lang]}
                      </span>
                    </div>
                    <div className="borderless-heading text-2xl font-bold">{converted.timeLabel}</div>
                    <div className="hairline-rule w-20" />
                    <div className="borderless-body text-[15px] font-semibold">{slot.title[lang]}</div>
                    <p className="borderless-muted text-xs leading-relaxed">{slot.note[lang]}</p>
                  </div>
                )
              })}
            </div>

            <p className="borderless-muted text-xs max-w-2xl">
              {schedule?.note[lang]}
            </p>
          </div>
        </Html>
      )}
    </StationFocusGroup>
  )
}
