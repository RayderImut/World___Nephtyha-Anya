import { ExternalLink, X } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

export function VideoModal() {
  const activeVideo = useAppStore((s) => s.activeVideo)
  const setActiveVideo = useAppStore((s) => s.setActiveVideo)
  const lang = useAppStore((s) => s.lang)

  if (!activeVideo) return null

  const formattedDate = activeVideo.published
    ? (() => {
        const d = new Date(
          activeVideo.published.includes('T') ? activeVideo.published : `${activeVideo.published}T00:00:00Z`
        )
        return Number.isNaN(d.getTime())
          ? activeVideo.published
          : d.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })
      })()
    : ''

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={activeVideo.title[lang]}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 sm:p-8"
      onClick={() => setActiveVideo(null)}
    >
      <div
        className="w-full max-w-4xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="borderless-eyebrow text-[#00F0FF]">
              {activeVideo.badge[lang]}
              {formattedDate ? ` · ${lang === 'id' ? 'Rilis' : 'Released'} ${formattedDate}` : ''}
              {activeVideo.meta ? ` · ${activeVideo.meta}` : ''}
            </p>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#F4F0FA] tracking-[0.1em] mt-0.5">
              {activeVideo.title[lang]}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setActiveVideo(null)}
            aria-label="Close video player"
            className="text-[#F4F0FA] opacity-75 hover:opacity-100 p-1"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black shadow-2xl">
          <iframe
            src={`https://www.youtube.com/embed/${activeVideo.id}?autoplay=1&rel=0`}
            title={activeVideo.title[lang]}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#C8BFE0] max-w-2xl">
            {activeVideo.description[lang]}
          </p>
          <a
            href={activeVideo.url}
            target="_blank"
            rel="noopener noreferrer"
            className="editorial-cta text-xs text-[#F6D365]"
          >
            <span>{lang === 'id' ? 'Buka di YouTube' : 'Open on YouTube'}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  )
}
