// Layout = posisi lubang foto (slot). Semua foto berasio 4:3.

function grid({ cols, rows, slotW, gap, pad, top, bottom, aspect = 4 / 3 }) {
  const slotH = Math.round(slotW / aspect)
  const width = pad * 2 + cols * slotW + (cols - 1) * gap
  const height = top + rows * slotH + (rows - 1) * gap + bottom
  const slots = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      slots.push({ x: pad + c * (slotW + gap), y: top + r * (slotH + gap), w: slotW, h: slotH })
    }
  }
  // footerY = garis awal area tulisan di bawah foto
  return { width, height, slots, footerY: height - bottom }
}

export const LAYOUTS = {
  'strip-3': { id: 'strip-3', label: 'Strip', count: 3, ...grid({ cols: 1, rows: 3, slotW: 520, gap: 20, pad: 40, top: 40, bottom: 230 }) },
  'strip-4': { id: 'strip-4', label: 'Strip', count: 4, ...grid({ cols: 1, rows: 4, slotW: 520, gap: 20, pad: 40, top: 40, bottom: 230 }) },
  'grid-4': { id: 'grid-4', label: 'Grid 2×2', count: 4, ...grid({ cols: 2, rows: 2, slotW: 520, gap: 24, pad: 48, top: 48, bottom: 240 }) },
  'grid-6': { id: 'grid-6', label: 'Grid 2×3', count: 6, ...grid({ cols: 2, rows: 3, slotW: 520, gap: 24, pad: 48, top: 48, bottom: 240 }) },
}

export function layoutsFor(count) {
  return Object.values(LAYOUTS).filter((l) => l.count === count)
}
