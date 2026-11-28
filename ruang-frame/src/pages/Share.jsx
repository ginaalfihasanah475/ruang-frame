import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase, publicUrl } from '../lib/supabase.js'
import { APP_NAME } from '../config.js'

// Halaman yang dibuka setelah pengunjung scan QR: /s/:token
export default function Share() {
  const { token } = useParams()
  const [state, setState] = useState({ loading: true, data: null, error: null })

  useEffect(() => {
    if (!supabase) {
      setState({ loading: false, data: null, error: 'Supabase belum dikonfigurasi.' })
      return
    }
    supabase.rpc('get_shared_creation', { p_token: token }).then(({ data, error }) => {
      if (error) setState({ loading: false, data: null, error: error.message })
      else setState({ loading: false, data: data?.[0] ?? null, error: null })
    })
  }, [token])

  const imageUrl = state.data ? publicUrl('creations', state.data.image_path) : null

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center px-6 py-10 text-center">
      <p className="font-serif text-2xl">{APP_NAME}</p>

      {state.loading && <p className="mt-20 text-cocoa/70">Memuat foto…</p>}

      {!state.loading && !imageUrl && (
        <div className="mt-20">
          <p className="text-lg font-semibold">Foto tidak ditemukan</p>
          <p className="mt-1 text-sm text-cocoa/70">Link mungkin sudah kedaluwarsa.</p>
        </div>
      )}

      {imageUrl && (
        <>
          <img src={imageUrl} alt="Hasil photobooth" className="mt-6 w-full rounded-2xl shadow-xl" />
          <a href={imageUrl} download className="btn-primary mt-6 w-full">
            ⬇ Unduh Foto
          </a>
          <p className="mt-3 text-xs text-cocoa/60">
            Di iPhone: tekan lama foto lalu pilih “Tambahkan ke Foto”.
          </p>
        </>
      )}

      <Link to="/" className="btn-ghost mt-10">
        Buat fotomu sendiri ✨
      </Link>
    </div>
  )
}
