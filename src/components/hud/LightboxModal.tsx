import { useMemo } from 'react'
import { X } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { resolveImageSrc } from '../../utils/AssetRegistry'

export function LightboxModal() {
  const lightboxItem = useAppStore((s) => s.lightboxItem)
  const setLightboxItem = useAppStore((s) => s.setLightboxItem)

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lightboxItem.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 sm:p-8"
      onClick={() => setLightboxItem(null)}
    >
      <div
        className="w-full max-w-4xl flex flex-col items-center space-y-4"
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
          <button
            type="button"
            onClick={() => setLightboxItem(null)}
            aria-label="Close lightbox"
            className="text-[#F4F0FA] opacity-75 hover:opacity-100 p-1"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="flex max-h-[72vh] w-full items-center justify-center overflow-hidden">
          <img
            src={imgSrc}
            alt={lightboxItem.title}
            className="max-h-[70vh] max-w-full object-contain rounded-lg shadow-2xl"
          />
        </div>

        {lightboxItem.caption && (
          <p className="text-center text-xs sm:text-sm text-[#C8BFE0] max-w-2xl">
            {lightboxItem.caption}
          </p>
        )}
      </div>
    </div>
  )
}
