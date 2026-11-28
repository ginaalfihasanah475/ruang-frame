import { useEffect, useState } from 'react'
import { getTheme } from './themes.js'
import { LAYOUTS } from './layouts.js'
import { findCustomFrame, loadPngFrame } from './pngFrames.js'
import { loadDbFrame } from './dbFrames.js'

/**
 * Ubah pilihan frame di store ({ themeId, layoutId }) menjadi { theme, layout }.
 * Hasil: undefined = masih memuat, null = tidak valid, object = siap dipakai.
 */
export function useResolvedFrame(frame) {
  const [resolved, setResolved] = useState(undefined)

  useEffect(() => {
    let cancelled = false
    async function resolve() {
      if (!frame) return null
      // Custom frame pengunjung (Supabase)
      if (frame.themeId.startsWith('db-')) return loadDbFrame(frame.themeId.slice(3))
      // Frame PNG di folder public/frames
      if (frame.layoutId === 'png') {
        const def = findCustomFrame(frame.themeId)
        return def ? await loadPngFrame(def) : null
      }
      // Frame bawaan (kode)
      const theme = getTheme(frame.themeId)
      const layout = LAYOUTS[frame.layoutId]
      return theme && layout ? { theme, layout } : null
    }
    resolve().then((r) => {
      if (!cancelled) setResolved(r ?? null)
    })
    return () => {
      cancelled = true
    }
  }, [frame])

  return resolved
}
