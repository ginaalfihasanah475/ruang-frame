import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase, publicUrl } from '../lib/supabase.js'
import { APP_NAME } from '../config.js'

// Halaman yang dibuka setelah pengunjung scan QR: /s/:token
export default function Share() {
  const { token } = useParams()
  const [state, setState] = useState({ loading: true, data: null, error: null })
  const [canShare, setCanShare] = useState(false)

  useEffect(() => {
    if (!supabase) {
      setState({ loading: false, data: null, error: 'Supabase belum dikonfigurasi.' })
      return
    }
    supabase.rpc('get_shared_creation', { p_token: token }).then(({ data, error }) => {
      if (error) setState({ loading: false, data: null, error: error.message })
      else setState({ loading: false, data: data?.[0] ?? null, error: null })
    })

    try {
      const test = new File([new Blob(['x'], { type: 'image/jpeg' })], 'x.jpg', { type: 'image/jpeg' })
      setCanShare(Boolean(navigator.canShare?.({ files: [test] })))
    } catch {
      setCanShare(false)
    }
  }, [token])

  const path = state.data?.image_path
  const imageUrl = path ? publicUrl('creations', path) : null
  const downloadUrl = path ? publicUrl('creations', path, { download: `ruang-frame-${token}.jpg` }) : null

  async function share() {
    try {
      const blob = await fetch(imageUrl).then((r) => r.blob())
      const file = new File([blob], `ruang-frame-${token}.jpg`, { type: 'image/jpeg' })
      await navigator.share({ files: [file], title: APP_NAME })
    } catch {
      // dibatalkan atau tidak didukung
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center bg-cream px-6 py-8 text-center">
      <p className="font-serif text-2xl font-semibold">{APP_NAME}</p>

      {state.loading && (
        <div className="mt-24">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blush border-t-rose" />
          <p className="mt-4 text-cocoa/70">Memuat foto…</p>
        </div>
      )}

      {!state.loading && !imageUrl && (
        <div className="mt-24">
          <p className="text-5xl">🕰️</p>
          <p className="mt-4 text-lg font-semibold">Foto tidak ditemukan</p>
          <p className="mt-1 text-sm text-cocoa/70">Link mungkin sudah kedaluwarsa atau salah ketik.</p>
        </div>
      )}

      {imageUrl && (
        <>
          <p className="mt-2 text-sm text-cocoa/70">Ini fotomu! ✨</p>
          <img src={imageUrl} alt="Hasil photobooth" className="mt-5 max-h-[65dvh] w-auto rounded-xl shadow-xl" />

          <div className="mt-6 flex w-full flex-col gap-3">
            {canShare && (
              <button onClick={share} className="btn-primary w-full">
                📤 Simpan / Bagikan
              </button>
            )}
            <a href={downloadUrl} className={`${canShare ? 'btn-ghost' : 'btn-primary'} w-full`}>
              ⬇ Download Foto
            </a>
          </div>
          <p className="mt-3 text-xs text-cocoa/60">
            iPhone: tekan lama foto lalu pilih “Simpan ke Foto”.
          </p>
        </>
      )}

      <Link to="/" className="btn-ghost mt-10">
        Buat fotomu sendiri ✨
      </Link>
    </div>
  )
}
