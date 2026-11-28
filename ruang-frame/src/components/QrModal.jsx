import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { SHARE_EXPIRE_DAYS } from '../config.js'

/**
 * Pop-up QR Code.
 * state: { status: 'uploading' | 'ready' | 'error', url?, error? }
 */
export default function QrModal({ state, onClose, onRetry, onDone, doneLabel = 'Selesai' }) {
  const [copied, setCopied] = useState(false)

  // Tutup dengan tombol Esc
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function copy() {
    try {
      await navigator.clipboard.writeText(state.url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // clipboard tidak tersedia — abaikan
    }
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 grid place-items-center bg-ink/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-[2rem] bg-cream p-7 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {state.status === 'uploading' && (
          <div className="py-10">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blush border-t-rose" />
            <p className="mt-5 font-semibold">Menyiapkan QR Code…</p>
            <p className="mt-1 text-sm text-cocoa/60">Mengunggah foto, sebentar ya</p>
          </div>
        )}

        {state.status === 'error' && (
          <div className="py-6">
            <p className="text-4xl">😢</p>
            <p className="mt-3 font-semibold">QR gagal dibuat</p>
            <p className="mt-2 text-sm text-cocoa/70">{state.error}</p>
            <div className="mt-6 flex gap-2">
              <button onClick={onClose} className="btn-ghost flex-1">
                Tutup
              </button>
              <button onClick={onRetry} className="btn-primary flex-1">
                Coba Lagi
              </button>
            </div>
          </div>
        )}

        {state.status === 'ready' && (
          <>
            <h2 className="font-serif text-3xl">Scan me! 📱</h2>
            <p className="mt-1 text-sm text-cocoa/70">Buka kamera HP lalu arahkan ke QR ini</p>

            <div className="mx-auto mt-5 w-fit rounded-3xl bg-white p-4 shadow">
              <QRCodeSVG value={state.url} size={240} level="M" marginSize={1} fgColor="#2e2520" bgColor="#ffffff" />
            </div>

            <p className="mt-4 break-all text-xs text-cocoa/60">{state.url}</p>
            <p className="mt-1 text-xs text-cocoa/60">Link berlaku {SHARE_EXPIRE_DAYS} hari</p>

            <div className="mt-5 flex gap-2">
              <button onClick={copy} className="btn-ghost flex-1 py-2.5 text-sm">
                {copied ? '✓ Tersalin' : 'Salin Link'}
              </button>
              <button onClick={onDone ?? onClose} className="btn-primary flex-1 py-2.5 text-sm">
                {doneLabel}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
