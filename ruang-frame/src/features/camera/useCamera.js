import { useCallback, useEffect, useRef, useState } from 'react'

function errorMessage(err) {
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Izin kamera ditolak. Klik ikon gembok/kamera di address bar, pilih "Izinkan", lalu tekan Coba Lagi.'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'Kamera tidak ditemukan di perangkat ini.'
    case 'NotReadableError':
      return 'Kamera sedang dipakai aplikasi lain (Zoom, Meet, WhatsApp, dll). Tutup aplikasinya lalu tekan Coba Lagi.'
    default:
      return `Kamera gagal dibuka${err?.message ? `: ${err.message}` : '.'}`
  }
}

/**
 * Hook untuk mengakses kamera.
 * Pakai: const cam = useCamera(); <video ref={cam.videoRef} ... />
 */
export function useCamera() {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [facingMode, setFacingMode] = useState('user') // 'user' = depan, 'environment' = belakang
  const [status, setStatus] = useState('starting') // starting | ready | error
  const [error, setError] = useState(null)
  const [canSwitch, setCanSwitch] = useState(false)
  const [attempt, setAttempt] = useState(0)

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }, [])

  useEffect(() => {
    let cancelled = false

    async function start() {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setStatus('error')
        setError('Kamera hanya bisa dipakai lewat HTTPS (link Vercel/Codespaces) atau localhost.')
        return
      }

      setStatus('starting')
      setError(null)
      stopStream()

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        })

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }

        streamRef.current = stream
        const video = videoRef.current
        if (video) {
          video.srcObject = stream
          await video.play().catch(() => {})
        }

        // Daftar kamera baru lengkap setelah izin diberikan
        const devices = await navigator.mediaDevices.enumerateDevices()
        if (!cancelled) {
          setCanSwitch(devices.filter((d) => d.kind === 'videoinput').length > 1)
          setStatus('ready')
        }
      } catch (err) {
        if (!cancelled) {
          setStatus('error')
          setError(errorMessage(err))
        }
      }
    }

    start()
    return () => {
      cancelled = true
      stopStream()
    }
  }, [facingMode, attempt, stopStream])

  const toggleFacing = useCallback(() => {
    setFacingMode((m) => (m === 'user' ? 'environment' : 'user'))
  }, [])

  const retry = useCallback(() => setAttempt((a) => a + 1), [])

  /** Pastikan video tetap jalan (misalnya setelah disembunyikan) */
  const resume = useCallback(() => {
    videoRef.current?.play().catch(() => {})
  }, [])

  /**
   * Ambil satu foto dari video.
   * Dipotong di tengah dengan rasio 4:3 — sama persis dengan yang terlihat di preview (object-cover).
   */
  const capture = useCallback(({ mirror = false, aspect = 4 / 3, maxWidth = 1600 } = {}) => {
    const video = videoRef.current
    if (!video || !video.videoWidth) return null

    const vw = video.videoWidth
    const vh = video.videoHeight
    let sw = vw
    let sh = vw / aspect
    if (sh > vh) {
      sh = vh
      sw = vh * aspect
    }
    const sx = (vw - sw) / 2
    const sy = (vh - sh) / 2

    const outW = Math.min(maxWidth, Math.round(sw))
    const outH = Math.round(outW / aspect)

    const canvas = document.createElement('canvas')
    canvas.width = outW
    canvas.height = outH
    const ctx = canvas.getContext('2d')
    if (mirror) {
      ctx.translate(outW, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outW, outH)
    return canvas.toDataURL('image/jpeg', 0.92)
  }, [])

  return { videoRef, status, error, facingMode, canSwitch, toggleFacing, retry, resume, capture }
}
