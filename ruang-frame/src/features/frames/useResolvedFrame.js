import { useEffect, useState } from 'react'
import { getTheme } from './themes.js'
import { LAYOUTS } from './layouts.js'
import { findCustomFrame, loadPngFrame } from './pngFrames.js'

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
      if (frame.layoutId === 'png') {
        const def = findCustomFrame(frame.themeId)
        return def ? await loadPngFrame(def) : null
      }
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
