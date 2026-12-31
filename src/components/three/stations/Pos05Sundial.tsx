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
  const sundialRingRef = useRef<THREE.Mesh>(null)
  const gnomonShadowRef = useRef<THREE.Mesh>(null)

  const isDivine = activeRealm === 'divine'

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

              {/* Real-Time Timezone Switcher: WIB · WITA · WIT · UTC */}
              <div className="flex items-center gap-3">
                {TIMEZONE_LIST.map((tz) => {
                  const active = timezone === tz
                  return (
                    <button
                      key={tz}
                      type="button"
                      onClick={() => setTimezone(tz)}
                      className={`text-xs tracking-[0.22em] uppercase transition-all pb-1 ${
                        active ? 'opacity-100 font-bold' : 'opacity-55 hover:opacity-90'
                      }`}
                      style={{
                        color: active ? 'var(--realm-accent)' : 'var(--realm-ink)',
                        borderBottom: active ? '1px solid var(--realm-accent)' : '1px solid transparent',
                      }}
                    >
                      {tz}
                    </button>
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
