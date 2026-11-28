import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { composeFrame } from '../features/editor/composeFrame.js'
import { useResolvedFrame } from '../features/frames/useResolvedFrame.js'
import { useSessionStore } from '../store/sessionStore.js'
import { uploadCreation } from '../features/share/uploadCreation.js'
import { useAuth } from '../features/auth/AuthProvider.jsx'
import { useBooth } from '../features/booth/booth.js'
import QrModal from '../components/QrModal.jsx'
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
  const { photos, frame, edits, resetSession } = useSessionStore()
  const resolved = useResolvedFrame(frame)

  const canvasRef = useRef(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [canShare, setCanShare] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)
  const [qr, setQr] = useState({ status: 'idle' })
  const { user } = useAuth()
  const uploadRef = useRef(null) // { key, promise } — supaya satu hasil foto hanya di-upload sekali
  const [savedKey, setSavedKey] = useState(null)
  const [saveState, setSaveState] = useState({ status: 'idle' })
  const currentKey = `${previewUrl}|${user?.id ?? 'guest'}`
  const booth = useBooth((s) => s.enabled)
  const autoQrDone = useRef(false)

  // Penjaga: harus ada foto & frame yang cocok
  useEffect(() => {
    if (!photos.length) navigate('/studio', { replace: true })
    else if (resolved === null || (resolved && resolved.layout.count !== photos.length))
      navigate('/frames', { replace: true })
  }, [photos.length, resolved, navigate])

  // Susun hasil akhir resolusi penuh
  useEffect(() => {
    if (!resolved || resolved.layout.count !== photos.length) return
    let cancelled = false
    let url = null

    composeFrame({ ...resolved, photos, edits }).then(async (canvas) => {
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
  }, [photos, resolved, edits])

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

  // Upload sekali saja per hasil foto (dan per akun); kalau hasilnya berubah, upload ulang.
  // Saat login, hasil upload otomatis tersimpan permanen di My Creations.
  function ensureUploaded() {
    if (uploadRef.current?.key === currentKey) return uploadRef.current.promise
    const promise = uploadCreation(canvasRef.current)
    uploadRef.current = { key: currentKey, promise }
    promise.catch(() => {
      if (uploadRef.current?.promise === promise) uploadRef.current = null
    })
    return promise
  }

  async function makeQr() {
    if (!canvasRef.current) return
    setQrOpen(true)
    setQr({ status: 'uploading' })
    try {
      const res = await ensureUploaded()
      setQr({ status: 'ready', url: res.url })
      if (user) setSavedKey(currentKey)
    } catch (err) {
      setQr({ status: 'error', error: err.message })
    }
  }

  async function saveToAccount() {
    if (!canvasRef.current) return
    setSaveState({ status: 'saving' })
    try {
      await ensureUploaded()
      setSavedKey(currentKey)
      setSaveState({ status: 'idle' })
    } catch (err) {
      setSaveState({ status: 'error', error: err.message })
    }
  }

  const isSaved = Boolean(user) && savedKey === currentKey

  // Mode booth: QR langsung muncul begitu hasil foto siap
  useEffect(() => {
    if (booth && previewUrl && !autoQrDone.current) {
      autoQrDone.current = true
      makeQr()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booth, previewUrl])

  function finishBoothSession() {
    resetSession()
    navigate('/')
  }

  const closeQr = useCallback(() => setQrOpen(false), [])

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
        <div id="print-area" className="flex justify-center">
          {previewUrl ? (
            <img src={previewUrl} alt="Hasil photobooth" className="max-h-[78dvh] max-w-full rounded-lg shadow-2xl" />
          ) : (
            <div className="grid h-[60dvh] w-64 animate-pulse place-items-center rounded-lg bg-beige text-sm text-cocoa/60">
              Menyusun foto…
            </div>
          )}
        </div>

        <div className="no-print flex flex-col gap-3">
          <h1 className="font-serif text-3xl">Yay, jadi! 🎉</h1>
          <p className="mb-2 text-sm text-cocoa/70">
            Frame: <strong>{resolved?.theme.name}</strong>
          </p>

          <button onClick={makeQr} disabled={!previewUrl} className="btn-primary py-4 text-base disabled:opacity-40">
            📱 Ambil di HP (QR Code)
          </button>
          <button onClick={() => download('png')} disabled={!previewUrl} className="btn-ghost disabled:opacity-40">
            ⬇ Download PNG (kualitas terbaik)
          </button>
          <button onClick={() => download('jpg')} disabled={!previewUrl} className="btn-ghost disabled:opacity-40">
            ⬇ Download JPG (ukuran kecil)
          </button>
          {user ? (
            <button
              onClick={saveToAccount}
              disabled={!previewUrl || isSaved || saveState.status === 'saving'}
              className="btn-ghost disabled:opacity-60"
            >
              {isSaved ? '✓ Tersimpan di My Creations' : saveState.status === 'saving' ? 'Menyimpan…' : '💾 Simpan ke My Creations'}
            </button>
          ) : (
            <Link to="/login?next=/result" className="text-center text-xs text-cocoa/60 underline">
              Masuk untuk menyimpan foto ini selamanya
            </Link>
          )}
          {saveState.status === 'error' && <p className="text-xs text-rose">{saveState.error}</p>}
          {canShare && (
            <button onClick={share} className="btn-ghost">
              📤 Bagikan
            </button>
          )}
          <button onClick={() => window.print()} disabled={!previewUrl} className="btn-ghost disabled:opacity-40">
            🖨 Cetak
          </button>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <Link to="/editor" className="rounded-full bg-white py-3 text-center text-sm font-medium hover:bg-beige">
              ✏️ Edit
            </Link>
            <Link to="/frames" className="rounded-full bg-white py-3 text-center text-sm font-medium hover:bg-beige">
              Frame
            </Link>
            <button onClick={newSession} className="rounded-full bg-white py-3 text-sm font-medium hover:bg-beige">
              Foto Lagi
            </button>
          </div>
        </div>
      </main>

      {qrOpen && (
        <QrModal
          state={qr}
          onClose={closeQr}
          onRetry={makeQr}
          onDone={booth ? finishBoothSession : undefined}
          doneLabel={booth ? 'Selesai, foto lagi ✨' : 'Selesai'}
        />
      )}
    </div>
  )
}
