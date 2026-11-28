// Kumpulan fungsi kecil untuk menggambar di Canvas

export const FONTS = {
  serifItalic: (px) => `italic 500 ${px}px "Playfair Display", Georgia, serif`,
  serif: (px) => `600 ${px}px "Playfair Display", Georgia, serif`,
  sans: (px) => `700 ${px}px "Plus Jakarta Sans", system-ui, sans-serif`,
  sansRegular: (px) => `500 ${px}px "Plus Jakarta Sans", system-ui, sans-serif`,
  mono: (px) => `700 ${px}px "Courier New", Courier, monospace`,
}

/** Angka acak yang selalu sama untuk seed yang sama (supaya dekorasi tidak berubah-ubah) */
export function mulberry32(seed) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function roundRectPath(ctx, x, y, w, h, r = 0) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

export function solid(ctx, L, color) {
  ctx.fillStyle = color
  ctx.fillRect(0, 0, L.width, L.height)
}

/** Jumlah dekorasi menyesuaikan luas frame */
export const density = (L, areaPerItem) => Math.round((L.width * L.height) / areaPerItem)

export function scatter(L, count, seed, draw) {
  const rand = mulberry32(seed)
  for (let i = 0; i < count; i++) draw(rand() * L.width, rand() * L.height, rand)
}

export function heart(ctx, x, y, size, color) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 32, size / 32)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, 14)
  ctx.bezierCurveTo(-2, 10, -16, 4, -16, -6)
  ctx.bezierCurveTo(-16, -14, -5, -17, 0, -9)
  ctx.bezierCurveTo(5, -17, 16, -14, 16, -6)
  ctx.bezierCurveTo(16, 4, 2, 10, 0, 14)
  ctx.fill()
  ctx.restore()
}

/** Bintang kilau 4 sudut */
export function sparkle(ctx, x, y, r, color) {
  ctx.save()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.quadraticCurveTo(x, y, x, y + r)
  ctx.quadraticCurveTo(x, y, x - r, y)
  ctx.quadraticCurveTo(x, y, x, y - r)
  ctx.fill()
  ctx.restore()
}
