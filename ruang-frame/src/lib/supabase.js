import { createClient } from '@supabase/supabase-js'

// Rapikan URL: buang spasi, garis miring di akhir, dan "/rest/v1" kalau ikut tersalin.
// URL yang benar hanya: https://xxxx.supabase.co
const url = import.meta.env.VITE_SUPABASE_URL?.trim()
  .replace(/\/+$/, '')
  .replace(/\/rest\/v1$/, '')
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

export const isSupabaseConfigured = Boolean(url && key)

if (!isSupabaseConfigured) {
  console.warn(
    '[Supabase] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY belum diisi. ' +
      'Salin .env.example menjadi .env.local lalu isi nilainya.',
  )
}

// null kalau belum dikonfigurasi, supaya aplikasi tetap bisa jalan saat tahap awal
export const supabase = isSupabaseConfigured ? createClient(url, key) : null

/**
 * URL publik untuk file di Storage.
 * options.download = 'nama-file.jpg' -> browser langsung mengunduh, bukan membuka gambar
 */
export function publicUrl(bucket, path, options) {
  if (!supabase || !path) return null
  return supabase.storage.from(bucket).getPublicUrl(path, options).data.publicUrl
}
