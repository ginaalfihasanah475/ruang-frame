// Custom frame buatan pengunjung (disimpan di Supabase: tabel `frames` + bucket `frames`)
import { useCallback, useEffect, useState } from 'react'
import { supabase, publicUrl } from '../../lib/supabase.js'
import { detectSlots } from './pngFrames.js'

const MAX_SIZE = 5 * 1024 * 1024 // 5 MB, sama dengan batas bucket

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    // Wajib supaya canvas yang memakai gambar dari Supabase tetap bisa di-download
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Gagal memuat gambar frame.'))
    img.src = src
  })
}

function randomId() {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function rowToFrame(row, image) {
  return {
    theme: {
      id: `db-${row.id}`,
      dbId: row.id,
      name: row.name,
      category: 'custom',
      moods: row.moods ?? [],
      kind: 'png',
      image,
      imagePath: row.image_path,
    },
    layout: {
      id: 'png',
      label: 'PNG',
      count: row.slots.length,
      width: row.canvas_width,
      height: row.canvas_height,
      slots: row.slots,
    },
  }
}

const cache = new Map()
function buildFrame(row) {
  if (!cache.has(row.id)) {
    cache.set(
      row.id,
      loadImage(publicUrl('frames', row.image_path))
        .then((img) => rowToFrame(row, img))
        .catch(() => null),
    )
  }
  return cache.get(row.id)
}

export async function listMyFrames(userId) {
  const { data, error } = await supabase
    .from('frames')
    .select('*')
    .eq('created_by', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (await Promise.all(data.map(buildFrame))).filter(Boolean)
}

export async function loadDbFrame(id) {
  if (!supabase) return null
  const { data } = await supabase.from('frames').select('*').eq('id', id).maybeSingle()
  return data ? buildFrame(data) : null
}

/** Hook daftar custom frame milik user yang sedang login */
export function useMyFrames(user) {
  const [frames, setFrames] = useState([])
  const userId = user?.id

  const reload = useCallback(() => {
    if (!userId || !supabase) {
      setFrames([])
      return
    }
    listMyFrames(userId)
      .then(setFrames)
      .catch(() => setFrames([]))
  }, [userId])

  useEffect(() => {
    reload()
  }, [reload])

  return { frames, reload }
}

/** Baca file PNG dari komputer/HP, lalu deteksi lubang fotonya */
export async function analyzePngFile(file) {
  if (file.type !== 'image/png') throw new Error('File harus berformat PNG.')
  if (file.size > MAX_SIZE) throw new Error('Ukuran file maksimal 5 MB.')
  const url = URL.createObjectURL(file)
  try {
    const image = await loadImage(url)
    const { width, height, slots } = detectSlots(image)
    return { image, width, height, slots, objectUrl: url }
  } catch (err) {
    URL.revokeObjectURL(url)
    throw err
  }
}

/** Upload PNG ke Storage + simpan datanya ke tabel frames */
export async function saveCustomFrame({ file, analysis, name, userId }) {
  if (!analysis.slots.length) throw new Error('Tidak ada area transparan untuk foto.')
  const path = `${userId}/${randomId()}.png`

  const { error: upErr } = await supabase.storage
    .from('frames')
    .upload(path, file, { contentType: 'image/png', upsert: false })
  if (upErr) throw new Error(upErr.message)

  const { data, error } = await supabase
    .from('frames')
    .insert({
      name: name.trim() || 'Frame-ku',
      category: 'custom',
      moods: [],
      layout: `png-${analysis.slots.length}`,
      canvas_width: analysis.width,
      canvas_height: analysis.height,
      slots: analysis.slots,
      image_path: path,
      created_by: userId,
      is_public: false, // hanya terlihat oleh pembuatnya
    })
    .select()
    .single()

  if (error) {
    await supabase.storage.from('frames').remove([path]) // bersihkan file yang telanjur ter-upload
    throw new Error(error.message)
  }
  return data
}

export async function deleteCustomFrame(theme) {
  await supabase.storage.from('frames').remove([theme.imagePath])
  const { error } = await supabase.from('frames').delete().eq('id', theme.dbId)
  if (error) throw new Error(error.message)
  cache.delete(theme.dbId)
}
