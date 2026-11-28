import { useEffect, useState } from 'react'
import { CUSTOM_FRAMES } from './customFrames.js'

/**
 * Cari area transparan (lubang foto) di dalam gambar PNG.
 * Area transparan yang menyentuh tepi gambar diabaikan (dianggap latar luar).
 */
export function detectSlots(img, { alphaThreshold = 16, step = 4, minAreaRatio = 0.01 } = {}) {
  const w = img.naturalWidth
  const h = img.naturalHeight
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const data = ctx.getImageData(0, 0, w, h).data

  // Sampel tiap `step` piksel supaya cepat
  const gw = Math.ceil(w / step)
  const gh = Math.ceil(h / step)
  const transparent = new Uint8Array(gw * gh)
  for (let gy = 0; gy < gh; gy++) {
    const py = Math.min(gy * step + (step >> 1), h - 1)
    for (let gx = 0; gx < gw; gx++) {
      const px = Math.min(gx * step + (step >> 1), w - 1)
      transparent[gy * gw + gx] = data[(py * w + px) * 4 + 3] < alphaThreshold ? 1 : 0
    }
  }

  const seen = new Uint8Array(gw * gh)
  const boxes = []
  const stack = []

  for (let start = 0; start < transparent.length; start++) {
    if (!transparent[start] || seen[start]) continue

    let minX = gw, minY = gh, maxX = 0, maxY = 0, count = 0, touchesEdge = false
    stack.push(start)
    seen[start] = 1

    while (stack.length) {
      const i = stack.pop()
      const x = i % gw
      const y = (i / gw) | 0
      count++
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
      if (x === 0 || y === 0 || x === gw - 1 || y === gh - 1) touchesEdge = true

      const neighbors = [x > 0 ? i - 1 : -1, x < gw - 1 ? i + 1 : -1, y > 0 ? i - gw : -1, y < gh - 1 ? i + gw : -1]
      for (const n of neighbors) {
        if (n >= 0 && transparent[n] && !seen[n]) {
          seen[n] = 1
          stack.push(n)
        }
      }
    }

    if (!touchesEdge && count * step * step >= minAreaRatio * w * h) {
      boxes.push({
        x: minX * step,
        y: minY * step,
        w: (maxX - minX + 1) * step,
        h: (maxY - minY + 1) * step,
      })
    }
  }

  // Urutkan: baris dari atas ke bawah, lalu kiri ke kanan
  boxes.sort((a, b) => (Math.abs(a.y - b.y) < Math.min(a.h, b.h) / 2 ? a.x - b.x : a.y - b.y))
  return { width: w, height: h, slots: boxes }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Gagal memuat ${src}`))
    img.src = src
  })
}

// Hasil deteksi disimpan supaya tidak dihitung ulang
const cache = new Map()

/** Ubah definisi di customFrames.js menjadi { theme, layout } yang bisa dipakai composeFrame */
export function loadPngFrame(def) {
  if (!cache.has(def.id)) {
    cache.set(
      def.id,
      loadImage(def.src)
        .then((image) => {
          const { width, height, slots } = detectSlots(image)
          if (!slots.length) {
            console.warn(`[Frame PNG] "${def.src}" tidak punya area transparan untuk foto.`)
            return null
          }
          return {
            theme: { ...def, moods: def.moods ?? [], kind: 'png', image },
            layout: { id: 'png', label: 'PNG', count: slots.length, width, height, slots },
          }
        })
        .catch((err) => {
          console.warn('[Frame PNG]', err.message)
          return null
        }),
    )
  }
  return cache.get(def.id)
}

export function findCustomFrame(id) {
  return CUSTOM_FRAMES.find((f) => f.id === id) ?? null
}

/** Hook: muat semua frame PNG */
export function usePngFrames() {
  const [frames, setFrames] = useState([])
  useEffect(() => {
    let cancelled = false
    Promise.all(CUSTOM_FRAMES.map(loadPngFrame)).then((list) => {
      if (!cancelled) setFrames(list.filter(Boolean))
    })
    return () => {
      cancelled = true
    }
  }, [])
  return frames
}
