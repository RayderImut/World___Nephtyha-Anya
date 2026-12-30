import { useEffect } from 'react'
import { useAppStore } from '../../store/useAppStore'

export function ToastNotification() {
  const toastMessage = useAppStore((s) => s.toastMessage)
  const toastNonce = useAppStore((s) => s.toastNonce)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const clearToast = useAppStore((s) => s.clearToast)

  useEffect(() => {
    if (!toastMessage) return
    const timer = window.setTimeout(() => clearToast(), 2400)
    return () => window.clearTimeout(timer)
  }, [toastMessage, toastNonce, clearToast])

  if (!toastMessage) return null

  const isDivine = activeRealm === 'divine'

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-8 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 text-xs font-semibold tracking-[0.18em] uppercase transition-all"
      style={{
        background: isDivine ? 'rgba(255, 244, 235, 0.92)' : 'rgba(5, 4, 10, 0.9)',
        color: isDivine ? '#2C1E16' : '#00F0FF',
        borderBottom: isDivine ? '1px solid #D4AF37' : '1px solid #00F0FF',
        boxShadow: isDivine
          ? '0 10px 30px rgba(212, 175, 55, 0.35)'
          : '0 10px 30px rgba(0, 240, 255, 0.28)',
      }}
    >
      {toastMessage}
    </div>
  )
}
