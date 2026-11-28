import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(url && key)

if (!isSupabaseConfigured) {
  console.warn(
    '[Supabase] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY belum diisi. ' +
      'Salin .env.example menjadi .env.local lalu isi nilainya.',
  )
}

// null kalau belum dikonfigurasi, supaya aplikasi tetap bisa jalan saat tahap awal
export const supabase = isSupabaseConfigured ? createClient(url, key) : null

/** URL publik untuk file di Storage */
export function publicUrl(bucket, path) {
  if (!supabase || !path) return null
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}
