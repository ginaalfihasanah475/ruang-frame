// Stiker memakai emoji, jadi tidak perlu file gambar.
// Posisi & ukuran disimpan relatif terhadap lebar/tinggi frame (0–1)
// supaya sama persis di preview kecil maupun hasil resolusi penuh.

export const STICKERS = ['💖', '✨', '🎀', '⭐', '🌸', '🦋', '👑', '😎', '🔥', '💋', '🍓', '🌈', '📸', '🎉', '☁️', '🍒', '🌷', '💌', '🧸', '🫶']

export const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'

let nextId = 1
export function createSticker(emoji) {
  return {
    id: `${Date.now()}-${nextId++}`,
    emoji,
    x: 0.5, // posisi tengah stiker (0–1 dari lebar frame)
    y: 0.5, // (0–1 dari tinggi frame)
    size: 0.14, // ukuran (relatif lebar frame)
    rotate: 0, // derajat
  }
}

export function drawStickers(ctx, layout, stickers = []) {
  for (const s of stickers) {
    const px = s.size * layout.width
    ctx.save()
    ctx.translate(s.x * layout.width, s.y * layout.height)
    ctx.rotate((s.rotate * Math.PI) / 180)
    ctx.font = `${px}px ${EMOJI_FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(s.emoji, 0, 0)
    ctx.restore()
  }
}
