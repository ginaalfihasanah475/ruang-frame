import { Outlet } from 'react-router-dom'
import Navbar from './Navbar.jsx'
import { APP_NAME } from '../config.js'

export default function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="py-8 text-center text-sm text-cocoa/60">
        © {new Date().getFullYear()} {APP_NAME} · Made with ♡
      </footer>
    </div>
  )
}
