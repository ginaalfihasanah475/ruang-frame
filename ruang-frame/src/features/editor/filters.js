// Filter foto diproses per piksel (bukan ctx.filter) supaya hasilnya
// sama persis di semua browser, termasuk Safari/iPhone.

import { mulberry32 } from '../frames/draw.js'

const GRAY = [0.299, 0.587, 0.114, 0, 0.299, 0.587, 0.114, 0, 0.299, 0.587, 0.114, 0]
const SEPIA = [0.393, 0.769, 0.189, 0, 0.349, 0.686, 0.168, 0, 0.272, 0.534, 0.131, 0]

function mix(matrix, amount) {
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
  return identity.map((v, i) => v + (matrix[i] - v) * amount)
}

export const PRESETS = [
  { id: 'normal', label: 'Normal', swatch: '#E9DFD3' },
  { id: 'vivid', label: 'Vivid', swatch: '#F28C7E', saturation: 30, contrast: 10 },
  { id: 'warm', label: 'Warm', swatch: '#F2B57A', matrix: [1.08, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0.88, 0], offset: [10, 4, -6] },
  { id: 'cool', label: 'Cool', swatch: '#8FB8E5', matrix: [0.92, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1.1, 0], offset: [-6, 2, 12] },
  { id: 'soft', label: 'Soft', swatch: '#F6D3D9', fade: 28, saturation: -15, brightness: 6 },
  { id: 'vintage', label: 'Vintage', swatch: '#C9A27A', matrix: mix(SEPIA, 0.45), fade: 20, vignette: 0.45 },
  { id: 'film', label: 'Film', swatch: '#9CB39A', fade: 18, offset: [0, 6, -4], grain: 14, saturation: -8, contrast: 8 },
  { id: 'bw', label: 'B&W', swatch: '#8A8A8A', matrix: GRAY, contrast: 12 },
  { id: 'noir', label: 'Noir', swatch: '#2E2E2E', matrix: GRAY, contrast: 35, vignette: 0.6, grain: 10 },
]

const PRESET_MAP = Object.fromEntries(PRESETS.map((p) => [p.id, p]))
const clamp = (v, min, max) => Math.max(min, Math.min(max, v))

/** true kalau tidak ada perubahan sama sekali (supaya bisa dilewati) */
export function isIdentity({ preset = 'normal', brightness = 0, contrast = 0, saturation = 0 } = {}) {
  return preset === 'normal' && !brightness && !contrast && !saturation
}

/**
 * Terapkan filter + slider ke ImageData (langsung mengubah datanya).
 * brightness/contrast/saturation: -100 sampai 100
 */
export function applyAdjustments(imageData, { preset = 'normal', brightness = 0, contrast = 0, saturation = 0 } = {}) {
  const p = PRESET_MAP[preset] ?? PRESET_MAP.normal
  const m = p.matrix
  const [or, og, ob] = p.offset ?? [0, 0, 0]
  const bright = ((p.brightness ?? 0) + brightness) * 1.2
  const c = clamp((p.contrast ?? 0) + contrast, -100, 100) * 1.28
  const cf = (259 * (c + 255)) / (255 * (259 - c))
  const sat = 1 + clamp((p.saturation ?? 0) + saturation, -100, 100) / 100
  const fade = p.fade ?? 0
  const fadeK = 1 - fade / 255
  const grain = p.grain ?? 0
  const vig = p.vignette ?? 0
  const rand = mulberry32(7)

  const { data, width, height } = imageData
  const cx = width / 2
  const cy = height / 2

  for (let y = 0, i = 0; y < height; y++) {
    const dy = (y - cy) / cy
    for (let x = 0; x < width; x++, i += 4) {
      let r = data[i]
      let g = data[i + 1]
      let b = data[i + 2]

      if (m) {
        const r2 = m[0] * r + m[1] * g + m[2] * b + m[3]
        const g2 = m[4] * r + m[5] * g + m[6] * b + m[7]
        const b2 = m[8] * r + m[9] * g + m[10] * b + m[11]
        r = r2
        g = g2
        b = b2
      }

      r += or + bright
      g += og + bright
      b += ob + bright

      r = (r - 128) * cf + 128
      g = (g - 128) * cf + 128
      b = (b - 128) * cf + 128

      if (sat !== 1) {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b
        r = lum + (r - lum) * sat
        g = lum + (g - lum) * sat
        b = lum + (b - lum) * sat
      }

      if (fade) {
        r = fade + r * fadeK
        g = fade + g * fadeK
        b = fade + b * fadeK
      }

      if (grain) {
        const n = (rand() - 0.5) * 2 * grain
        r += n
        g += n
        b += n
      }

      if (vig) {
        const dx = (x - cx) / cx
        const d2 = dx * dx + dy * dy // 0 di tengah, 2 di pojok
        const k = 1 - vig * Math.max(0, d2 - 0.3) / 1.7
        r *= k
        g *= k
        b *= k
      }

      data[i] = r // Uint8ClampedArray otomatis membatasi 0–255
      data[i + 1] = g
      data[i + 2] = b
    }
  }
  return imageData
}
