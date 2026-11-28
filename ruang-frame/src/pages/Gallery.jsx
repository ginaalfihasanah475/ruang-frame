import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import FrameCard from '../components/FrameCard.jsx'
import { THEMES, CATEGORIES, MOODS } from '../features/frames/themes.js'
import { LAYOUTS, layoutsFor } from '../features/frames/layouts.js'
import { usePngFrames } from '../features/frames/pngFrames.js'
import { useSessionStore } from '../store/sessionStore.js'
import { useAuth } from '../features/auth/AuthProvider.jsx'
import { useMyFrames } from '../features/frames/dbFrames.js'

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
        active ? 'bg-ink text-cream' : 'bg-white text-cocoa hover:bg-beige'
      }`}
    >
      {children}
    </button>
  )
}

export default function Gallery() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { photos, shotCount, frame, setFrame, mood, setMood } = useSessionStore()

  const count = photos.length || shotCount
  const layouts = layoutsFor(count)
  const [layoutId, setLayoutId] = useState(() =>
    frame && LAYOUTS[frame.layoutId]?.count === count ? frame.layoutId : layouts[0]?.id,
  )
  const layout = LAYOUTS[layoutId] ?? layouts[0]

  const category = params.get('category') ?? 'all'
  const pngFrames = usePngFrames()
  const { user } = useAuth()
  const { frames: myFrames } = useMyFrames(user)

  // Gabungan frame PNG (yang jumlah lubangnya cocok) + frame bawaan
  const allFrames = [
    ...myFrames.filter((f) => f.layout.count === count),
    ...pngFrames.filter((f) => f.layout.count === count),
    ...THEMES.map((theme) => ({ theme, layout })),
  ]
  const list = allFrames.filter(
    ({ theme: t }) => (category === 'all' || t.category === category) && (!mood || t.moods.includes(mood)),
  )

  function choose({ theme, layout: l }) {
    setFrame({ themeId: theme.id, layoutId: l.id })
    navigate(photos.length ? '/editor' : '/studio')
  }

  function randomFrame() {
    const pool = list.length ? list : allFrames
    choose(pool[Math.floor(Math.random() * pool.length)])
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="text-center">
        <h1 className="font-serif text-4xl md:text-5xl">Choose Your Frame</h1>
        {photos.length > 0 ? (
          <p className="mt-2 text-cocoa/70">
            Preview langsung pakai {photos.length} fotomu ·{' '}
            <Link to="/studio" className="text-rose underline">
              ulangi foto
            </Link>
          </p>
        ) : (
          <p className="mt-2 text-cocoa/70">
            Belum ada foto.{' '}
            <Link to="/studio" className="font-semibold text-rose underline">
              Mulai foto dulu 📸
            </Link>
          </p>
        )}
      </div>

      {/* Mood of the Day */}
      <div className="mt-8">
        <p className="mb-2 text-center text-xs font-semibold tracking-wider text-cocoa/60">MOOD OF THE DAY</p>
        <div className="flex gap-2 overflow-x-auto pb-2 md:flex-wrap md:justify-center">
          {MOODS.map((m) => (
            <Chip key={m.id} active={mood === m.id} onClick={() => setMood(mood === m.id ? null : m.id)}>
              {m.emoji} {m.label}
            </Chip>
          ))}
        </div>
      </div>

      {/* Kategori */}
      <div className="mt-4 flex gap-2 overflow-x-auto pb-2 md:flex-wrap md:justify-center">
        <Chip active={category === 'all'} onClick={() => setParams({})}>
          Semua
        </Chip>
        {CATEGORIES.filter((c) => c.id !== 'custom' || myFrames.length > 0).map((c) => (
          <Chip key={c.id} active={category === c.id} onClick={() => setParams({ category: c.id })}>
            {c.label}
          </Chip>
        ))}
      </div>

      {/* Layout + Random */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {layouts.length > 1 &&
          layouts.map((l) => (
            <Chip key={l.id} active={layout.id === l.id} onClick={() => setLayoutId(l.id)}>
              {l.label}
            </Chip>
          ))}
        <button type="button" onClick={randomFrame} className="btn-ghost py-2 text-sm">
          🎲 Random Frame
        </button>
        <Link to={user ? '/frames/new' : '/login?next=/frames/new'} className="btn-ghost py-2 text-sm">
          ＋ Upload Frame-mu
        </Link>
      </div>

      {/* Daftar frame */}
      {list.length === 0 ? (
        <p className="mt-16 text-center text-cocoa/60">Belum ada frame untuk kombinasi filter ini.</p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((f) => (
            <FrameCard
              key={f.theme.id}
              theme={f.theme}
              layout={f.layout}
              photos={photos}
              selected={frame?.themeId === f.theme.id}
              onSelect={() => choose(f)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
