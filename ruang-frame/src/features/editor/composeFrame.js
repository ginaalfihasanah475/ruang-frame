import { FONTS, roundRectPath } from '../frames/draw.js'
import { applyAdjustments, isIdentity } from './filters.js'
import { drawStickers } from './stickers.js'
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

/** Pengaturan editor default */
export const DEFAULT_EDITS = {
  preset: 'normal',
  brightness: 0,
  contrast: 0,
  saturation: 0,
  title: null, // null = pakai tulisan bawaan frame
  dateText: null, // null = tanggal hari ini
  showDate: true,
  stickers: [],
}

/** Gambar satu foto ke dalam slot (mode "cover"), plus filter kalau ada */
function drawPhoto(ctx, img, slot, style = {}, adjust = null, scale = 1) {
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
    const fit = Math.max(w / img.width, h / img.height)
    const sw = w / fit
    const sh = h / fit
    const sx = (img.width - sw) / 2
    const sy = (img.height - sh) / 2

    if (!adjust || isIdentity(adjust)) {
      ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
    } else {
      // Proses filter di canvas sementara seukuran hasil akhir (hemat untuk preview kecil)
      const tw = Math.max(1, Math.round(w * scale))
      const th = Math.max(1, Math.round(h * scale))
      const tmp = document.createElement('canvas')
      tmp.width = tw
      tmp.height = th
      const tctx = tmp.getContext('2d', { willReadFrequently: true })
      tctx.drawImage(img, sx, sy, sw, sh, 0, 0, tw, th)
      tctx.putImageData(applyAdjustments(tctx.getImageData(0, 0, tw, th), adjust), 0, 0)
      ctx.drawImage(tmp, x, y, w, h)
    }
  } else {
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

  if (title) {
    ctx.fillStyle = c.color
    ctx.font = FONTS[c.font](Math.round(b * 0.24))
    ctx.fillText(title, cx, L.footerY + b * (c.titleY ?? 0.42), L.width * 0.7)
  }

  ctx.fillStyle = c.subColor ?? c.color
  ctx.font = FONTS.sansRegular(Math.round(b * 0.085))
  ctx.fillText(date ? `${date}  ·  ${APP_NAME}` : APP_NAME, cx, L.footerY + b * (c.subY ?? 0.7), L.width * 0.8)
}

/**
 * Gabungkan foto + frame (+ filter, tulisan, stiker) menjadi satu canvas.
 * @param {object}   p
 * @param {object}   p.theme
 * @param {object}   p.layout
 * @param {string[]} p.photos     dataURL foto
 * @param {number}   [p.scale]    1 = resolusi penuh, 0.3 = thumbnail/preview
 * @param {object}   [p.edits]    lihat DEFAULT_EDITS
 * @param {boolean}  [p.withStickers] false saat preview editor (stiker ditampilkan sebagai elemen HTML)
 */
export async function composeFrame({ theme, layout, photos, scale = 1, edits = DEFAULT_EDITS, withStickers = true }) {
  await ensureFonts()
  const images = await Promise.all(layout.slots.map((_, i) => loadImage(photos[i])))

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(layout.width * scale)
  canvas.height = Math.round(layout.height * scale)
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)

  if (theme.kind === 'png') {
    // Frame PNG buatan sendiri: foto di bawah, gambar frame menimpa di atasnya
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, layout.width, layout.height)
    layout.slots.forEach((s, i) => {
      // dilebarkan 3px supaya tidak ada garis putih di tepi lubang
      drawPhoto(ctx, images[i], { x: s.x - 3, y: s.y - 3, w: s.w + 6, h: s.h + 6 }, {}, edits, scale)
    })
    ctx.drawImage(theme.image, 0, 0, layout.width, layout.height)
  } else {
    theme.background(ctx, layout)
    layout.slots.forEach((slot, i) => drawPhoto(ctx, images[i], slot, theme.photo, edits, scale))
    theme.decorate?.(ctx, layout)

    const text = {
      title: edits.title ?? theme.caption.title,
      date: edits.showDate ? (edits.dateText ?? formatDate()) : '',
    }
    if (theme.drawFooter) theme.drawFooter(ctx, layout, text)
    else defaultFooter(ctx, layout, theme, text)
  }

  if (withStickers) drawStickers(ctx, layout, edits.stickers)

  return canvas
}
