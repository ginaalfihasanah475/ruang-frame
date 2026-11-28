import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { composeFrame } from '../features/editor/composeFrame.js'
import { getTheme } from '../features/frames/themes.js'
import { LAYOUTS } from '../features/frames/layouts.js'
import { useSessionStore } from '../store/sessionStore.js'
import { APP_NAME } from '../config.js'

function fileStamp() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

export default function Result() {
  const navigate = useNavigate()
  const { photos, frame, resetSession } = useSessionStore()
  const theme = getTheme(frame?.themeId)
  const layout = LAYOUTS[frame?.layoutId]

  const canvasRef = useRef(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [canShare, setCanShare] = useState(false)

  // Belum ada foto / frame -> arahkan ke halaman yang sesuai
  useEffect(() => {
    if (!photos.length) navigate('/studio', { replace: true })
    else if (!theme || !layout || layout.count !== photos.length) navigate('/frames', { replace: true })
  }, [photos.length, theme, layout, navigate])

  useEffect(() => {
    if (!photos.length || !theme || !layout || layout.count !== photos.length) return
    let cancelled = false
    let url = null

    composeFrame({ theme, layout, photos }).then(async (canvas) => {
      if (cancelled) return
      canvasRef.current = canvas
      const blob = await canvasToBlob(canvas, 'image/png')
      if (cancelled || !blob) return
      url = URL.createObjectURL(blob)
      setPreviewUrl(url)

      const file = new File([blob], 'test.png', { type: 'image/png' })
      setCanShare(Boolean(navigator.canShare?.({ files: [file] })))
    })

    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [photos, theme, layout])

  async function download(type) {
    const canvas = canvasRef.current
    if (!canvas) return
    const isJpg = type === 'jpg'
    const blob = await canvasToBlob(canvas, isJpg ? 'image/jpeg' : 'image/png', 0.95)
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `ruang-frame-${fileStamp()}.${isJpg ? 'jpg' : 'png'}`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }

  async function share() {
    const canvas = canvasRef.current
    if (!canvas) return
    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92)
    const file = new File([blob], `ruang-frame-${fileStamp()}.jpg`, { type: 'image/jpeg' })
    try {
      await navigator.share({ files: [file], title: APP_NAME })
    } catch {
      // user menutup menu share — tidak apa-apa
    }
  }

  function newSession() {
    resetSession()
    navigate('/studio')
  }

  return (
    <div className="min-h-dvh bg-cream">
      <header className="no-print mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link to="/" className="font-serif text-xl font-semibold">
          {APP_NAME}
        </Link>
        <span className="rounded-full bg-sage px-3 py-1 text-xs font-semibold tracking-wider">SAVE YOUR MEMORIES</span>
      </header>

      <main className="mx-auto grid max-w-5xl items-center gap-8 px-4 pb-12 md:grid-cols-[1fr_320px]">
        {/* Hasil */}
        <div id="print-area" className="flex justify-center">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Hasil photobooth"
              className="max-h-[78dvh] max-w-full rounded-lg shadow-2xl"
            />
          ) : (
            <div className="grid h-[60dvh] w-64 animate-pulse place-items-center rounded-lg bg-beige text-sm text-cocoa/60">
              Menyusun foto…
            </div>
          )}
        </div>

        {/* Aksi */}
        <div className="no-print flex flex-col gap-3">
          <h1 className="font-serif text-3xl">Yay, jadi! 🎉</h1>
          <p className="mb-2 text-sm text-cocoa/70">
            Frame: <strong>{theme?.name}</strong>
          </p>

          <button onClick={() => download('png')} disabled={!previewUrl} className="btn-primary disabled:opacity-40">
            ⬇ Download PNG (kualitas terbaik)
          </button>
          <button onClick={() => download('jpg')} disabled={!previewUrl} className="btn-ghost disabled:opacity-40">
            ⬇ Download JPG (ukuran kecil)
          </button>
          {canShare && (
            <button onClick={share} className="btn-ghost">
              📤 Bagikan
            </button>
          )}
          <button onClick={() => window.print()} disabled={!previewUrl} className="btn-ghost disabled:opacity-40">
            🖨 Cetak
          </button>

          <div className="mt-4 flex gap-3">
            <Link to="/frames" className="flex-1 rounded-full bg-white py-3 text-center text-sm font-medium hover:bg-beige">
              Ganti Frame
            </Link>
            <button onClick={newSession} className="flex-1 rounded-full bg-white py-3 text-sm font-medium hover:bg-beige">
              Foto Lagi
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
