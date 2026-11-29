// Fitur "Foto Bareng": 2–4 orang foto di perangkat masing-masing,
// lalu foto semua orang digabung dalam satu frame.
import { supabase, isSupabaseConfigured, publicUrl } from '../../lib/supabase.js'
import { FONTS, roundRectPath } from '../frames/draw.js'

// ---------------------------------------------------------------------
// Keanggotaan disimpan di browser (kode room -> token rahasia anggota)
// ---------------------------------------------------------------------
const memoryFallback = new Map()
const storageKey = (code) => `ruang-frame-room-${code}`

export function getMembership(code) {
  try {
    const raw = localStorage.getItem(storageKey(code))
    if (raw) return JSON.parse(raw)
  } catch {
    // localStorage tidak tersedia
  }
  return memoryFallback.get(code) ?? null
}

function saveMembership(code, data) {
  memoryFallback.set(code, data)
  try {
    localStorage.setItem(storageKey(code), JSON.stringify(data))
  } catch {
    // abaikan
  }
}

// ---------------------------------------------------------------------
// Panggilan ke Supabase
// ---------------------------------------------------------------------
function ensureSupabase() {
  if (!isSupabaseConfigured) throw new Error('Supabase belum terhubung.')
}

function friendly(err) {
  const msg = err?.message ?? String(err)
  if (/could not find the function|does not exist/i.test(msg))
    return 'Fitur room belum aktif. Jalankan supabase/migration-room.sql di Supabase.'
  if (/failed to fetch|network|load failed/i.test(msg)) return 'Koneksi internet bermasalah. Coba lagi.'
  return msg
}

export async function createRoom({ name, maxPeople, shotCount }) {
  ensureSupabase()
  const { data, error } = await supabase.rpc('create_room', {
    p_name: name,
    p_max_people: maxPeople,
    p_shot_count: shotCount,
  })
  if (error) throw new Error(friendly(error))
  saveMembership(data.code, { token: data.member_token, slot: data.slot, name })
  return data.code
}

export async function joinRoom(code, name) {
  ensureSupabase()
  const { data, error } = await supabase.rpc('join_room', { p_code: code, p_name: name })
  if (error) throw new Error(friendly(error))
  saveMembership(data.code, { token: data.member_token, slot: data.slot, name })
  return data.code
}

export async function getRoom(code) {
  ensureSupabase()
  const { data, error } = await supabase.rpc('get_room', { p_code: code })
  if (error) throw new Error(friendly(error))
  return data // null kalau tidak ada / kedaluwarsa
}

/** Perkecil foto sebelum upload supaya cepat di internet lambat */
async function toUploadBlob(dataUrl, maxWidth = 1280) {
  const img = await loadImage(dataUrl)
  const scale = Math.min(1, maxWidth / img.width)
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * scale)
  c.height = Math.round(img.height * scale)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return new Promise((resolve) => c.toBlob(resolve, 'image/jpeg', 0.86))
}

function randomId() {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

/** Upload semua foto milik user lalu daftarkan ke room */
export async function submitRoomPhotos(code, photos, onProgress) {
  ensureSupabase()
  const membership = getMembership(code)
  if (!membership) throw new Error('Kamu belum tergabung di room ini.')

  const paths = []
  for (let i = 0; i < photos.length; i++) {
    const blob = await toUploadBlob(photos[i])
    const path = `rooms/${code}/${randomId()}.jpg`
    const { error } = await supabase.storage
      .from('creations')
      .upload(path, blob, { contentType: 'image/jpeg', upsert: false })
    if (error) throw new Error(friendly(error))
    paths.push(path)
    onProgress?.(i + 1, photos.length)
  }

  const { error } = await supabase.rpc('submit_room_photos', { p_member_token: membership.token, p_photos: paths })
  if (error) throw new Error(friendly(error))
}

// ---------------------------------------------------------------------
// Menggabungkan foto semua anggota
// ---------------------------------------------------------------------
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous' // wajib supaya hasilnya tetap bisa di-download
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Gagal memuat foto anggota room.'))
    img.src = src
  })
}

/** Posisi kotak tiap orang di dalam satu foto (rasio 4:3) */
function cells(n, W, H, gap) {
  if (n <= 1) return [{ x: 0, y: 0, w: W, h: H }]
  if (n === 4) {
    const w = (W - gap) / 2
    const h = (H - gap) / 2
    return [
      { x: 0, y: 0, w, h },
      { x: w + gap, y: 0, w, h },
      { x: 0, y: h + gap, w, h },
      { x: w + gap, y: h + gap, w, h },
    ]
  }
  const w = (W - gap * (n - 1)) / n // 2 atau 3 orang: berjajar ke samping
  return Array.from({ length: n }, (_, i) => ({ x: i * (w + gap), y: 0, w, h: H }))
}

function drawCover(ctx, img, { x, y, w, h }) {
  const fit = Math.max(w / img.width, h / img.height)
  const sw = w / fit
  const sh = h / fit
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h)
}

function drawNameTag(ctx, name, cell) {
  const size = Math.round(Math.min(cell.w, cell.h) * 0.07)
  ctx.font = FONTS.sans(size)
  const padX = size * 0.6
  const tw = ctx.measureText(name).width + padX * 2
  const th = size * 1.6
  const x = cell.x + size * 0.6
  const y = cell.y + size * 0.6 // di kiri atas, supaya tidak bertabrakan dengan hiasan frame
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  roundRectPath(ctx, x, y, tw, th, th / 2)
  ctx.fill()
  ctx.fillStyle = '#2E2520'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(name, x + padX, y + th / 2)
}

/**
 * Gabungkan foto ke-i dari setiap anggota menjadi satu foto 4:3.
 * Hasil: array dataURL sepanjang shot_count -> bisa langsung dipakai di halaman Frame/Editor.
 */
export async function buildGroupPhotos(room, { showNames = true } = {}) {
  const members = room.members.filter((m) => m.submitted && m.photos?.length === room.shot_count)
  if (members.length < 2) throw new Error('Minimal 2 orang harus sudah foto.')

  const images = await Promise.all(
    members.map((m) => Promise.all(m.photos.map((p) => loadImage(publicUrl('creations', p))))),
  )

  const W = 1600
  const H = 1200
  const gap = 10
  const layout = cells(members.length, W, H, gap)
  const result = []

  for (let shot = 0; shot < room.shot_count; shot++) {
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, W, H)
    members.forEach((m, i) => {
      drawCover(ctx, images[i][shot], layout[i])
      if (showNames) drawNameTag(ctx, m.name, layout[i])
    })
    result.push(c.toDataURL('image/jpeg', 0.9))
  }
  return result
}
