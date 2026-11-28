// Foto contoh (gradasi pastel + emoji) untuk pajangan frame di Home & layar booth
import { useEffect, useState } from 'react'
import { composeFrame } from '../editor/composeFrame.js'
import { getTheme } from './themes.js'
import { LAYOUTS } from './layouts.js'
import { EMOJI_FONT } from '../editor/stickers.js'

const PALETTES = [
  ['#F6D3D9', '#E58FA0'],
  ['#D6CDEE', '#9C8FD0'],
  ['#CFE0C3', '#8FAF7F'],
  ['#FBE3C4', '#E9A86B'],
]
const EMOJIS = ['😊', '🥰', '😎', '🤪']

let cached = null
export function samplePhotos() {
  if (cached) return cached
  cached = PALETTES.map(([a, b], i) => {
    const c = document.createElement('canvas')
    c.width = 800
    c.height = 600
    const ctx = c.getContext('2d')
    const g = ctx.createLinearGradient(0, 0, 800, 600)
    g.addColorStop(0, a)
    g.addColorStop(1, b)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 800, 600)
    ctx.font = `300px ${EMOJI_FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(EMOJIS[i], 400, 320)
    return c.toDataURL('image/jpeg', 0.85)
  })
  return cached
}

/** Render beberapa frame bawaan dengan foto contoh -> array dataURL */
export function useShowcase(themeIds, scale = 0.4) {
  const [images, setImages] = useState([])
  const key = themeIds.join(',')

  useEffect(() => {
    let cancelled = false
    const photos = samplePhotos()
    Promise.all(
      key.split(',').map((id) =>
        composeFrame({ theme: getTheme(id), layout: LAYOUTS['strip-4'], photos, scale }).then((c) =>
          c.toDataURL('image/jpeg', 0.85),
        ),
      ),
    ).then((list) => {
      if (!cancelled) setImages(list)
    })
    return () => {
      cancelled = true
    }
  }, [key, scale])

  return images
}
