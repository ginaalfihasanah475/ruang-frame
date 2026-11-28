import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useBooth, useWakeLock, exitFullscreen, enterFullscreen } from './booth.js'
import { useSessionStore } from '../../store/sessionStore.js'

const IDLE_MS = 150_000 // 2,5 menit tanpa sentuhan -> kembali ke awal
const WARN_MS = 15_000 // peringatan muncul 15 detik sebelumnya
const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'wheel']

export default function BoothController() {
  const { enabled, setEnabled } = useBooth()
  const navigate = useNavigate()
  const location = useLocation()
  const resetSession = useSessionStore((s) => s.resetSession)
  const [warning, setWarning] = useState(false)
  const [confirmExit, setConfirmExit] = useState(false)

  useWakeLock(enabled)

  // Aktifkan / matikan lewat URL: ?booth=1 atau ?booth=0
  useEffect(() => {
    const flag = new URLSearchParams(location.search).get('booth')
    if (flag === '1') setEnabled(true)
    if (flag === '0') setEnabled(false)
  }, [location.search, setEnabled])

  // Kembali ke awal otomatis kalau tidak ada aktivitas
  useEffect(() => {
    if (!enabled || location.pathname === '/') {
      setWarning(false)
      return
    }
    let warnTimer
    let resetTimer
    const restart = () => {
      clearTimeout(warnTimer)
      clearTimeout(resetTimer)
      setWarning(false)
      warnTimer = setTimeout(() => setWarning(true), IDLE_MS - WARN_MS)
      resetTimer = setTimeout(() => {
        resetSession()
        navigate('/')
      }, IDLE_MS)
    }
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, restart, { passive: true }))
    restart()
    return () => {
      clearTimeout(warnTimer)
      clearTimeout(resetTimer)
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, restart))
    }
  }, [enabled, location.pathname, navigate, resetSession])

  useEffect(() => {
    if (!confirmExit) return
    const t = setTimeout(() => setConfirmExit(false), 3000)
    return () => clearTimeout(t)
  }, [confirmExit])

  if (!enabled) return null

  return (
    <>
      {warning && (
        <div className="no-print fixed inset-x-0 top-4 z-[60] mx-auto w-fit animate-fade-up rounded-full bg-ink px-5 py-3 text-sm text-cream shadow-xl">
          Masih di sana? Sentuh layar supaya tidak kembali ke awal ⏳
        </div>
      )}

      <div className="no-print fixed bottom-3 right-3 z-[60] flex gap-2 opacity-40 transition hover:opacity-100">
        <button
          onClick={enterFullscreen}
          className="rounded-full bg-white/80 px-3 py-1.5 text-xs shadow backdrop-blur"
          title="Layar penuh"
        >
          ⛶
        </button>
        <button
          onClick={() => {
            if (!confirmExit) return setConfirmExit(true)
            setEnabled(false)
            exitFullscreen()
          }}
          className={`rounded-full px-3 py-1.5 text-xs shadow backdrop-blur ${
            confirmExit ? 'bg-rose text-white' : 'bg-white/80'
          }`}
        >
          {confirmExit ? 'Ketuk lagi untuk keluar' : 'Keluar booth'}
        </button>
      </div>
    </>
  )
}
