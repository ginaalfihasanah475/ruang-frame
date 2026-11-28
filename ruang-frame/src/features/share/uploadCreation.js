import { supabase, isSupabaseConfigured } from '../../lib/supabase.js'
import { SHARE_EXPIRE_DAYS } from '../../config.js'

// Ubah pesan error Supabase menjadi pesan yang mudah dipahami
function friendlyError(err) {
  const msg = err?.message ?? String(err)
  if (/row-level security|policy|unauthorized/i.test(msg))
    return 'Akses ditolak oleh Supabase. Pastikan file schema.sql sudah dijalankan di SQL Editor.'
  if (/bucket not found/i.test(msg)) return 'Bucket "creations" belum ada. Jalankan schema.sql di Supabase.'
  if (/could not find the function|does not exist/i.test(msg))
    return 'Fungsi create_creation belum ada. Jalankan schema.sql di Supabase.'
  if (/failed to fetch|network|load failed/i.test(msg)) return 'Koneksi internet bermasalah. Coba lagi.'
  if (/exceeded|too large|payload/i.test(msg)) return 'Ukuran foto terlalu besar.'
  return msg
}

function randomId() {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

/**
 * Upload hasil foto ke Supabase Storage, lalu buat link berbagi.
 * @param {HTMLCanvasElement} canvas  hasil composeFrame resolusi penuh
 * @returns {Promise<{ token: string, url: string, path: string }>}
 */
export async function uploadCreation(canvas) {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase belum terhubung. Cek Environment Variables di Vercel lalu redeploy.')
  }

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9))
  if (!blob) throw new Error('Gagal menyiapkan gambar.')

  const d = new Date()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const path = `${d.getFullYear()}/${month}/${randomId()}.jpg`

  const { error: uploadError } = await supabase.storage
    .from('creations')
    .upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false })
  if (uploadError) throw new Error(friendlyError(uploadError))

  const { data: token, error: rpcError } = await supabase.rpc('create_creation', {
    p_image_path: path,
    p_expire_days: SHARE_EXPIRE_DAYS,
  })
  if (rpcError) throw new Error(friendlyError(rpcError))

  return { token, path, url: `${window.location.origin}/s/${token}` }
}
