// Mode Booth: tampilan khusus laptop/tablet yang dipajang di pameran.
// - Layar pembuka "Sentuh untuk mulai"
// - Layar tidak mati sendiri (Wake Lock)
// - Otomatis kembali ke awal kalau tidak disentuh beberapa saat
// - QR Code langsung muncul di halaman hasil
import { useEffect } from 'react'
import { create } from 'zustand'

const STORAGE_KEY = 'ruang-frame-booth'

function readSaved() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export const useBooth = create((set) => ({
  enabled: readSaved(),
  setEnabled: (enabled) => {
    try {
      localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0')
    } catch {
      // penyimpanan browser tidak tersedia — tetap jalan tanpa disimpan
    }
    set({ enabled })
  },
}))

export function enterFullscreen() {
  const el = document.documentElement
  if (!document.fullscreenElement) el.requestFullscreen?.().catch(() => {})
}

export function exitFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
}

/** Jaga layar tetap menyala selama mode booth aktif */
export function useWakeLock(active) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock = null
    let stopped = false

    const request = async () => {
      try {
        lock = await navigator.wakeLock.request('screen')
      } catch {
        // ditolak browser (misalnya baterai lemah) — abaikan
      }
    }
    const onVisible = () => {
      if (!stopped && document.visibilityState === 'visible') request()
    }

    request()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', onVisible)
      lock?.release().catch(() => {})
    }
  }, [active])
}
