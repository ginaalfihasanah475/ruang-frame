import { FONTS, roundRectPath } from '../frames/draw.js'
import { APP_NAME } from '../../config.js'

// ---------- Font: Canvas baru bisa memakai font Google setelah selesai dimuat ----------
let fontsReady = null
function ensureFonts() {
  if (!fontsReady) {
    fontsReady = document.fonts
      ? Promise.all([
          document.fonts.load(FONTS.serifItalic(48)),
          document.fonts.load(FONTS.serif(48)),
          document.fonts.load(FONTS.sans(48)),
          document.fonts.load(FONTS.sansRegular(24)),
        ]).catch(() => {})
      : Promise.resolve()
  }
  return fontsReady
}

// ---------- Cache gambar supaya foto yang sama tidak dimuat berulang ----------
const imageCache = new Map()
function loadImage(src) {
  if (!src) return Promise.resolve(null)
  if (imageCache.size > 24) imageCache.clear()
  if (!imageCache.has(src)) {
    imageCache.set(
      src,
      new Promise((resolve) => {
        const img = new Image()
        img.onload = () => resolve(img)
        img.onerror = () => resolve(null)
        img.src = src
      }),
    )
  }
  return imageCache.get(src)
}

export function formatDate(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`
}

/** Gambar satu foto ke dalam slot dengan mode "cover" (penuh, dipotong di tengah) */
function drawPhoto(ctx, img, slot, style = {}) {
  const { radius = 0, border = 0, borderColor = '#FFFFFF' } = style

  if (border) {
    ctx.fillStyle = borderColor
    roundRectPath(ctx, slot.x, slot.y, slot.w, slot.h, radius + border / 2)
    ctx.fill()
  }

  const x = slot.x + border
  const y = slot.y + border
  const w = slot.w - border * 2
  const h = slot.h - border * 2

  ctx.save()
  roundRectPath(ctx, x, y, w, h, radius)
  ctx.clip()

  if (img) {
    const scale = Math.max(w / img.width, h / img.height)
    const sw = w / scale
    const sh = h / scale
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h)
  } else {
    // Placeholder kalau belum ada foto
    ctx.fillStyle = '#E9DFD3'
    ctx.fillRect(x, y, w, h)
    ctx.fillStyle = '#C9B8A6'
    ctx.font = FONTS.sans(Math.round(h * 0.12))
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('FOTO', x + w / 2, y + h / 2)
  }
  ctx.restore()
}

function defaultFooter(ctx, L, theme, { title, date }) {
  const c = theme.caption
  const b = L.height - L.footerY
  const cx = L.width / 2
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.fillStyle = c.color
  ctx.font = FONTS[c.font](Math.round(b * 0.24))
  ctx.fillText(title, cx, L.footerY + b * (c.titleY ?? 0.42), L.width * 0.7)

  ctx.fillStyle = c.subColor ?? c.color
  ctx.font = FONTS.sansRegular(Math.round(b * 0.085))
  ctx.fillText(`${date}  ·  ${APP_NAME}`, cx, L.footerY + b * (c.subY ?? 0.7), L.width * 0.8)
}

/**
 * Gabungkan foto + frame menjadi satu canvas.
 * @param {object} p
 * @param {object} p.theme   - dari themes.js
 * @param {object} p.layout  - dari layouts.js
 * @param {string[]} p.photos - dataURL foto
 * @param {number} [p.scale] - 1 = resolusi penuh, 0.25 = thumbnail
 * @param {string} [p.title] - ganti tulisan default
 * @param {string} [p.date]
 */
export async function composeFrame({ theme, layout, photos, scale = 1, title, date }) {
  await ensureFonts()
  const images = await Promise.all(layout.slots.map((_, i) => loadImage(photos[i])))

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(layout.width * scale)
  canvas.height = Math.round(layout.height * scale)
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)

  theme.background(ctx, layout)
  layout.slots.forEach((slot, i) => drawPhoto(ctx, images[i], slot, theme.photo))
  theme.decorate?.(ctx, layout)

  const text = { title: title ?? theme.caption.title, date: date ?? formatDate() }
  if (theme.drawFooter) theme.drawFooter(ctx, layout, text)
  else defaultFooter(ctx, layout, theme, text)

  return canvas
}
