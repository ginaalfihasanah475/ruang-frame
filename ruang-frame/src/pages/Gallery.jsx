import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import FrameCard from '../components/FrameCard.jsx'
import { THEMES, CATEGORIES, MOODS } from '../features/frames/themes.js'
import { LAYOUTS, layoutsFor } from '../features/frames/layouts.js'
import { useSessionStore } from '../store/sessionStore.js'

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
  const list = THEMES.filter(
    (t) => (category === 'all' || t.category === category) && (!mood || t.moods.includes(mood)),
  )

  function choose(theme) {
    setFrame({ themeId: theme.id, layoutId: layout.id })
    navigate(photos.length ? '/result' : '/studio')
  }

  function randomFrame() {
    const pool = list.length ? list : THEMES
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
        {CATEGORIES.map((c) => (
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
      </div>

      {/* Daftar frame */}
      {list.length === 0 ? (
        <p className="mt-16 text-center text-cocoa/60">Belum ada frame untuk kombinasi filter ini.</p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((t) => (
            <FrameCard
              key={t.id}
              theme={t}
              layout={layout}
              photos={photos}
              selected={frame?.themeId === t.id}
              onSelect={() => choose(t)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
