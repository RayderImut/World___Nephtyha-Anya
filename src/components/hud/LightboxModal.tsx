import { useEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw, X, ZoomIn } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { resolveImageSrc } from '../../utils/AssetRegistry'

/**
 * LightboxModal — HD 2K Viewer with Smooth Scroll-Wheel Zoom (1x–4x) & Drag-to-Pan:
 * - Scroll wheel forward zooms in, scroll wheel backward zooms out.
 * - Drag while zoomed to inspect details; double-click or press Reset to return to 1x.
 */
export function LightboxModal() {
  const lightboxItem = useAppStore((s) => s.lightboxItem)
  const setLightboxItem = useAppStore((s) => s.setLightboxItem)
  const lang = useAppStore((s) => s.lang)

  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const draggingRef = useRef(false)
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 })

  useEffect(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [lightboxItem])

  // Strictly isolate scroll-wheel zoom from the 3D website (Lenis / CameraRig / browser scroll)
  useEffect(() => {
    if (!lightboxItem) return
    const onCaptureWheel = (e: WheelEvent) => {
      e.preventDefault()
      e.stopImmediatePropagation()
      const delta = e.deltaY < 0 ? 0.22 : -0.22
      setZoom((prev) => {
        const next = Math.max(1, Math.min(4, Number((prev + delta).toFixed(2))))
        if (next <= 1.01) {
          setPan({ x: 0, y: 0 })
          return 1
        }
        return next
      })
    }
    window.addEventListener('wheel', onCaptureWheel, { passive: false, capture: true })
    return () => {
      window.removeEventListener('wheel', onCaptureWheel, { capture: true })
    }
  }, [lightboxItem])

  const imgSrc = useMemo(() => {
    if (!lightboxItem) return ''
    return resolveImageSrc(
      lightboxItem.assetPath,
      lightboxItem.realm,
      lightboxItem.variant,
      lightboxItem.title,
      lightboxItem.subtitle,
      lightboxItem.slotIndex ?? 1
    )
  }, [lightboxItem])

  if (!lightboxItem) return null

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1.01) return
    draggingRef.current = true
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    setPan({ x: dragStartRef.current.panX + dx, y: dragStartRef.current.panY + dy })
  }

  const handlePointerUp = () => {
    draggingRef.current = false
  }

  const resetZoom = () => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lightboxItem.title}
      data-lenis-prevent
      onWheel={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 backdrop-blur-md p-4 sm:p-8 select-none"
      onClick={() => setLightboxItem(null)}
    >
      <div
        className="w-full max-w-5xl flex flex-col items-center space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex w-full items-start justify-between gap-4">
          <div>
            {lightboxItem.subtitle && (
              <p className="borderless-eyebrow text-[#F6D365]">{lightboxItem.subtitle}</p>
            )}
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#F4F0FA] tracking-[0.12em] uppercase mt-0.5">
              {lightboxItem.title}
            </h3>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[10.5px] font-semibold tracking-[0.14em] uppercase text-[#F6D365]">
              <ZoomIn className="h-3.5 w-3.5" />
              <span>{Math.round(zoom * 100)}%</span>
            </span>
            {zoom > 1.01 && (
              <button
                type="button"
                onClick={resetZoom}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[10.5px] font-semibold text-white transition-colors"
                aria-label="Reset zoom"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label="Close lightbox"
              className="text-[#F4F0FA] opacity-75 hover:opacity-100 p-1"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>

        <div
          data-lenis-prevent
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={resetZoom}
          className={`flex h-[74vh] w-full items-center justify-center overflow-hidden rounded-xl bg-black/40 ${
            zoom > 1.01 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
          }`}
        >
          <img
            src={imgSrc}
            alt={lightboxItem.title}
            draggable={false}
            className="max-h-[72vh] max-w-full object-contain rounded-lg shadow-2xl transition-transform duration-100 ease-out will-change-transform"
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            }}
          />
        </div>

        <div className="flex flex-col items-center gap-1 text-center">
          {lightboxItem.caption && (
            <p className="text-xs sm:text-sm text-[#C8BFE0] max-w-2xl">
              {lightboxItem.caption}
            </p>
          )}
          <p className="text-[10.5px] text-white/55 tracking-[0.12em]">
            {lang === 'id'
              ? 'Scroll roda mouse maju/mundur untuk Zoom In / Zoom Out · Seret untuk menggeser · Klik 2× untuk reset'
              : 'Scroll mouse wheel to Zoom In / Out · Drag to pan · Double-click to reset'}
          </p>
        </div>
      </div>
    </div>
  )
}
