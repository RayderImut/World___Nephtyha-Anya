import { useEffect, useState } from 'react'

type TransitionDir = 'to-dashboard' | 'to-cover'

/**
 * Bidirectional Cinematic Radial Light Veil for smooth Cover <-> Dashboard transitions.
 * Blooms softly at the midpoint of the 3D camera flight so the scene handoff feels alive
 * with zero abrupt cut or teleport feel.
 */
export function PhaseTransitionVeil() {
  const [active, setActive] = useState(false)
  const [dir, setDir] = useState<TransitionDir>('to-dashboard')

  useEffect(() => {
    let tMid: number | null = null
    let tEnd: number | null = null

    const onTrigger = (e: Event) => {
      const detail = (e as CustomEvent<{ direction?: TransitionDir }>).detail
      setDir(detail?.direction ?? 'to-dashboard')
      if (tMid) window.clearTimeout(tMid)
      if (tEnd) window.clearTimeout(tEnd)

      setActive(true)
      tMid = window.setTimeout(() => {
        setActive(false)
      }, 620)
    }

    window.addEventListener('nephthya:portal-veil', onTrigger)
    return () => {
      window.removeEventListener('nephthya:portal-veil', onTrigger)
      if (tMid) window.clearTimeout(tMid)
      if (tEnd) window.clearTimeout(tEnd)
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 transition-opacity duration-500 ease-out"
      style={{
        opacity: active ? 0.92 : 0,
        background:
          dir === 'to-dashboard'
            ? 'radial-gradient(circle at 50% 48%, rgba(255, 250, 232, 0.98) 0%, rgba(246, 211, 101, 0.82) 48%, rgba(16, 22, 44, 0.88) 100%)'
            : 'radial-gradient(circle at 50% 48%, rgba(255, 252, 240, 0.98) 0%, rgba(250, 226, 146, 0.88) 52%, rgba(169, 207, 242, 0.9) 100%)',
      }}
    />
  )
}
