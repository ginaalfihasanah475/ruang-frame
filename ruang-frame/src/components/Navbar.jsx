import { Link, NavLink } from 'react-router-dom'
import { APP_NAME } from '../config.js'
import { useAuth, displayName } from '../features/auth/AuthProvider.jsx'

const links = [
  { to: '/', label: 'Home' },
  { to: '/frames', label: 'Frames' },
  { to: '/room', label: 'Foto Bareng' },
  { to: '/my', label: 'My Creations' },
]

export default function Navbar() {
  const { user, profile, signOut } = useAuth()

  return (
    <header className="sticky top-0 z-30 px-4 pt-4">
      <nav className="mx-auto flex max-w-6xl items-center justify-between rounded-full border border-white/60 bg-white/70 px-5 py-3 shadow-sm backdrop-blur">
        <Link to="/" className="font-serif text-xl font-semibold tracking-tight">
          {APP_NAME}
        </Link>

        <ul className="hidden gap-1 md:flex">
          {links.map((l) => (
            <li key={l.to}>
              <NavLink
                to={l.to}
                end
                className={({ isActive }) =>
                  `rounded-full px-4 py-2 text-sm transition ${
                    isActive ? 'bg-blush text-ink' : 'text-cocoa/70 hover:text-ink'
                  }`
                }
              >
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>

        {user ? (
          <div className="flex items-center gap-1">
            <Link to="/my" className="max-w-[9rem] truncate rounded-full bg-blush px-3 py-2 text-sm font-medium">
              @{displayName(user, profile)}
            </Link>
            <button onClick={signOut} className="rounded-full px-3 py-2 text-sm text-cocoa/70 hover:bg-beige">
              Keluar
            </button>
          </div>
        ) : (
          <Link to="/login" className="rounded-full px-4 py-2 text-sm font-medium text-cocoa hover:bg-beige">
            Masuk
          </Link>
        )}
      </nav>
    </header>
  )
}
