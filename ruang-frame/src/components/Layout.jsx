import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import Navbar from './Navbar.jsx'
import { APP_NAME } from '../config.js'
import { useBooth, enterFullscreen } from '../features/booth/booth.js'

export default function Layout() {
  const location = useLocation()
  const navigate = useNavigate()
  const setBooth = useBooth((s) => s.setEnabled)

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      {/* key berubah tiap pindah halaman -> animasi masuk diputar ulang */}
      <main key={location.pathname} className="flex-1 animate-fade-up">
        <Outlet />
      </main>
      <footer className="flex flex-col items-center gap-2 py-8 text-sm text-cocoa/60">
        <span>
          © {new Date().getFullYear()} {APP_NAME} · Made with ♡
        </span>
        <button
          onClick={() => {
            setBooth(true)
            enterFullscreen()
            navigate('/')
          }}
          className="text-xs underline opacity-70 hover:opacity-100"
        >
          🖥 Aktifkan Mode Booth (untuk pameran)
        </button>
      </footer>
    </div>
  )
}
