// Desain frame dibuat dengan kode (Canvas), jadi tidak perlu file PNG
// dan otomatis cocok untuk semua layout (strip 3/4, grid 2x2, grid 2x3).
//
// Struktur satu tema:
//   background(ctx, L)  -> digambar SEBELUM foto
//   decorate(ctx, L)    -> digambar SESUDAH foto (opsional)
//   photo               -> gaya foto: radius sudut, tebal border, warna border
//   caption             -> tulisan default di bawah foto
//   drawFooter(...)     -> opsional, kalau tulisan butuh tata letak khusus

import { FONTS, solid, density, scatter, heart, sparkle, roundRectPath } from './draw.js'

export const CATEGORIES = [
  { id: 'cute', label: 'Cute & Lovely' },
  { id: 'street', label: 'Cool & Street' },
  { id: 'minimal', label: 'Calm & Minimalist' },
  { id: 'luxury', label: 'Luxury & Elegant' },
  { id: 'editorial', label: 'Typography & Editorial' },
  { id: 'seasonal', label: 'Seasonal Edition' },
  { id: 'custom', label: 'Frame-ku' }, // custom frame buatan pengunjung
]

export const MOODS = [
  { id: 'soft-girl', label: 'Soft Girl', emoji: '🎀' },
  { id: 'main-character', label: 'Main Character', emoji: '🎬' },
  { id: 'old-money', label: 'Old Money', emoji: '🥂' },
  { id: 'romantic', label: 'Romantic', emoji: '💌' },
  { id: 'vintage-soul', label: 'Vintage Soul', emoji: '📻' },
  { id: 'dark-academia', label: 'Dark Academia', emoji: '📚' },
]

const footerMid = (L, ratio) => L.footerY + (L.height - L.footerY) * ratio

export const THEMES = [
  // ---------------- CUTE ----------------
  {
    id: 'blush-hearts',
    name: 'Blush Hearts',
    category: 'cute',
    moods: ['soft-girl', 'romantic'],
    photo: { radius: 18, border: 8, borderColor: '#FFFFFF' },
    caption: { title: 'lovely day', font: 'serifItalic', color: '#C7586F', subColor: '#B07C86' },
    background(ctx, L) {
      solid(ctx, L, '#F6D3D9')
      scatter(L, density(L, 30000), 7, (x, y, r) => heart(ctx, x, y, 14 + r() * 18, 'rgba(255,255,255,0.55)'))
    },
    decorate(ctx, L) {
      const y = footerMid(L, 0.4)
      heart(ctx, L.width * 0.1, y, 34, '#E58FA0')
      heart(ctx, L.width * 0.9, y, 34, '#E58FA0')
    },
  },
  {
    id: 'lavender-dots',
    name: 'Lavender Dreams',
    category: 'cute',
    moods: ['soft-girl', 'main-character'],
    photo: { radius: 24, border: 0 },
    caption: { title: 'best friends forever', font: 'serifItalic', color: '#6B5B95', subColor: '#8E80B5' },
    background(ctx, L) {
      solid(ctx, L, '#E4DCF5')
      ctx.fillStyle = 'rgba(255,255,255,0.7)'
      const gap = 36
      for (let y = 0, row = 0; y < L.height + gap; y += gap, row++) {
        for (let x = row % 2 ? gap / 2 : 0; x < L.width + gap; x += gap) {
          ctx.beginPath()
          ctx.arc(x, y, 4, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    },
    decorate(ctx, L) {
      sparkle(ctx, L.width * 0.1, footerMid(L, 0.25), 18, '#FFFFFF')
      sparkle(ctx, L.width * 0.9, footerMid(L, 0.6), 22, '#FFFFFF')
      const s = L.slots[0]
      sparkle(ctx, s.x + s.w - 6, s.y + 6, 26, '#FFFFFF')
    },
  },

  // ---------------- STREET ----------------
  {
    id: 'street-checker',
    name: 'Checkmate',
    category: 'street',
    moods: ['main-character'],
    photo: { radius: 0, border: 0 },
    caption: { title: 'NO FILTER NEEDED', font: 'sans', color: '#FFFFFF', subColor: '#9A9A9A', titleY: 0.36, subY: 0.58 },
    background(ctx, L) {
      solid(ctx, L, '#111111')
      const size = 28
      const y = L.height - 50
      for (let x = 0, i = 0; x < L.width; x += size, i++) {
        ctx.fillStyle = i % 2 ? '#111111' : '#FFFFFF'
        ctx.fillRect(x, y, size, size / 2)
        ctx.fillStyle = i % 2 ? '#FFFFFF' : '#111111'
        ctx.fillRect(x, y + size / 2, size, size / 2)
      }
    },
    decorate(ctx, L) {
      const s = L.slots[0]
      sparkle(ctx, s.x + s.w - 14, s.y + 14, 26, '#C6F432')
      const last = L.slots[L.slots.length - 1]
      sparkle(ctx, last.x + 16, last.y + last.h - 16, 18, '#C6F432')
    },
  },
  {
    id: 'film-400',
    name: 'Film 400',
    category: 'street',
    moods: ['vintage-soul', 'dark-academia'],
    photo: { radius: 2, border: 0 },
    caption: { title: 'RUANG FRAME 400', font: 'mono', color: '#F2A93B', subColor: '#C9C2B6' },
    background(ctx, L) {
      solid(ctx, L, '#1C1A18')
      ctx.fillStyle = '#F2EDE4'
      for (let y = 12; y < L.height - 24; y += 34) {
        roundRectPath(ctx, 10, y, 18, 22, 4)
        ctx.fill()
        roundRectPath(ctx, L.width - 28, y, 18, 22, 4)
        ctx.fill()
      }
    },
    decorate(ctx, L) {
      ctx.font = FONTS.mono(20)
      ctx.fillStyle = '#F2A93B'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      L.slots.forEach((s, i) => ctx.fillText(`${i + 1}A ▸`, s.x + 12, s.y + s.h - 12))
    },
  },

  // ---------------- MINIMAL ----------------
  {
    id: 'cream-minimal',
    name: 'Cream Paper',
    category: 'minimal',
    moods: ['old-money', 'romantic'],
    photo: { radius: 4, border: 0 },
    caption: { title: 'a day to remember', font: 'serifItalic', color: '#5B4636', subColor: '#9B8878' },
    background(ctx, L) {
      solid(ctx, L, '#FBF7F1')
    },
    decorate(ctx, L) {
      ctx.strokeStyle = 'rgba(91,70,54,0.35)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(L.width * 0.3, L.footerY + 30)
      ctx.lineTo(L.width * 0.7, L.footerY + 30)
      ctx.stroke()
    },
  },
  {
    id: 'sage-calm',
    name: 'Sage Calm',
    category: 'minimal',
    moods: ['soft-girl', 'old-money'],
    photo: { radius: 14, border: 6, borderColor: '#F4F1EA' },
    caption: { title: 'just the two of us', font: 'serifItalic', color: '#FFFFFF', subColor: '#F4F1EA' },
    background(ctx, L) {
      solid(ctx, L, '#AFC2A5')
    },
    decorate(ctx, L) {
      sparkle(ctx, L.width * 0.12, footerMid(L, 0.35), 14, '#FFFFFF')
      sparkle(ctx, L.width * 0.88, footerMid(L, 0.5), 10, '#FFFFFF')
    },
  },

  // ---------------- LUXURY ----------------
  {
    id: 'noir-gold',
    name: 'Noir Gold',
    category: 'luxury',
    moods: ['old-money', 'dark-academia'],
    photo: { radius: 0, border: 3, borderColor: '#C9A961' },
    caption: { title: 'Ruang Frame', font: 'serif', color: '#D8BC7A', subColor: '#A89060' },
    background(ctx, L) {
      solid(ctx, L, '#141210')
    },
    decorate(ctx, L) {
      ctx.strokeStyle = '#C9A961'
      ctx.lineWidth = 2
      ctx.strokeRect(14, 14, L.width - 28, L.height - 28)
      ctx.lineWidth = 1
      ctx.strokeRect(22, 22, L.width - 44, L.height - 44)
    },
  },

  // ---------------- EDITORIAL ----------------
  {
    id: 'editorial-mag',
    name: 'Cover Story',
    category: 'editorial',
    moods: ['main-character'],
    photo: { radius: 0, border: 0 },
    caption: { title: 'RUANG', font: 'sans', color: '#E0312B', subColor: '#111111' },
    background(ctx, L) {
      solid(ctx, L, '#FFFFFF')
    },
    drawFooter(ctx, L, { title, date }) {
      const b = L.height - L.footerY
      const x = L.slots[0].x
      const maxW = L.width - x * 2
      ctx.fillStyle = '#111111'
      ctx.fillRect(x, L.footerY + b * 0.1, maxW, 3)
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = '#E0312B'
      ctx.font = FONTS.sans(Math.round(b * 0.42))
      ctx.fillText(title.toUpperCase(), x - 4, L.footerY + b * 0.58, maxW)
      ctx.fillStyle = '#111111'
      ctx.font = FONTS.mono(Math.round(b * 0.085))
      ctx.fillText(date ? `VOL.01 — ${date} — SPECIAL EDITION` : 'VOL.01 — SPECIAL EDITION', x, L.footerY + b * 0.8, maxW)
    },
  },

  // ---------------- SEASONAL ----------------
  {
    id: 'birthday-confetti',
    name: 'Birthday Party',
    category: 'seasonal',
    moods: ['romantic', 'soft-girl'],
    photo: { radius: 16, border: 8, borderColor: '#FFFFFF' },
    caption: { title: 'Happy Birthday!', font: 'serifItalic', color: '#E0577A', subColor: '#C98A73' },
    background(ctx, L) {
      const g = ctx.createLinearGradient(0, 0, 0, L.height)
      g.addColorStop(0, '#FFD3DF')
      g.addColorStop(1, '#FFE6C4')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, L.width, L.height)
      const colors = ['#E58FA0', '#F2B544', '#8FB8E5', '#9CC08F', '#B7A8E3']
      scatter(L, density(L, 9000), 21, (x, y, r) => {
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(r() * Math.PI)
        ctx.fillStyle = colors[Math.floor(r() * colors.length)]
        ctx.fillRect(-4, -8, 8, 16)
        ctx.restore()
      })
    },
  },
  {
    id: 'merry-bright',
    name: 'Merry & Bright',
    category: 'seasonal',
    moods: ['romantic', 'vintage-soul'],
    photo: { radius: 6, border: 8, borderColor: '#FDF6EC' },
    caption: { title: 'Merry & Bright', font: 'serifItalic', color: '#FFFFFF', subColor: '#F7D9A8' },
    background(ctx, L) {
      solid(ctx, L, '#A8232B')
      scatter(L, density(L, 6000), 33, (x, y, r) => {
        ctx.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.3})`
        ctx.beginPath()
        ctx.arc(x, y, 2 + r() * 4, 0, Math.PI * 2)
        ctx.fill()
      })
    },
    decorate(ctx, L) {
      sparkle(ctx, L.width * 0.12, footerMid(L, 0.38), 20, '#F7D9A8')
      sparkle(ctx, L.width * 0.88, footerMid(L, 0.38), 20, '#F7D9A8')
    },
  },
]

export function getTheme(id) {
  return THEMES.find((t) => t.id === id) ?? null
}

export function categoryLabel(id) {
  return CATEGORIES.find((c) => c.id === id)?.label ?? id
}
