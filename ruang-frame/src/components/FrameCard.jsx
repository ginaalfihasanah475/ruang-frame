import { useEffect, useState } from 'react'
import { composeFrame } from '../features/editor/composeFrame.js'
import { categoryLabel } from '../features/frames/themes.js'

// Thumbnail frame yang langsung memakai foto pengguna (live preview)
export default function FrameCard({ theme, layout, photos, selected, onSelect }) {
  const [src, setSrc] = useState(null)

  useEffect(() => {
    let cancelled = false
    setSrc(null)
    composeFrame({ theme, layout, photos, scale: 0.3 }).then((canvas) => {
      if (!cancelled) setSrc(canvas.toDataURL('image/jpeg', 0.82))
    })
    return () => {
      cancelled = true
    }
  }, [theme, layout, photos])

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group flex flex-col items-center rounded-3xl p-3 transition hover:bg-white ${
        selected ? 'bg-white ring-2 ring-rose' : ''
      }`}
    >
      <div className="flex h-64 w-full items-center justify-center">
        {src ? (
          <img
            src={src}
            alt={theme.name}
            className="max-h-full max-w-full rounded-md shadow-lg transition group-hover:-translate-y-1"
          />
        ) : (
          <div className="h-full w-24 animate-pulse rounded-md bg-beige" />
        )}
      </div>
      <p className="mt-3 text-sm font-semibold">{theme.name}</p>
      <p className="text-xs text-cocoa/60">{categoryLabel(theme.category)}</p>
    </button>
  )
}
