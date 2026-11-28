import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, publicUrl } from '../lib/supabase.js'
import { useAuth, displayName } from '../features/auth/AuthProvider.jsx'
import { useMyFrames, deleteCustomFrame } from '../features/frames/dbFrames.js'

function formatDateTime(iso) {
  return new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

/** Tombol hapus 2 langkah (klik sekali -> "Yakin?") supaya tidak terhapus tidak sengaja */
function DeleteButton({ onConfirm }) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!asking) return
    const t = setTimeout(() => setAsking(false), 3000)
    return () => clearTimeout(t)
  }, [asking])

  return (
    <button
      disabled={busy}
      onClick={async () => {
        if (!asking) return setAsking(true)
        setBusy(true)
        await onConfirm()
        setBusy(false)
        setAsking(false)
      }}
      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
        asking ? 'bg-rose text-white' : 'bg-beige text-cocoa hover:bg-blush'
      }`}
    >
      {busy ? '…' : asking ? 'Yakin hapus?' : '🗑'}
    </button>
  )
}

export default function MyCreations() {
  const { user, profile, loading } = useAuth()
  const { frames, reload: reloadFrames } = useMyFrames(user)
  const [tab, setTab] = useState('photos')
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!user) return
    const { data, error: err } = await supabase
      .from('creations')
      .select('id, image_path, share_token, created_at')
      .order('created_at', { ascending: false })
    if (err) setError(err.message)
    else setItems(data)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  useEffect(() => {
    load()
  }, [load])

  async function removeCreation(item) {
    setError('')
    await supabase.storage.from('creations').remove([item.image_path])
    const { error: err } = await supabase.from('creations').delete().eq('id', item.id)
    if (err) setError(err.message)
    else setItems((list) => list.filter((x) => x.id !== item.id))
  }

  async function removeFrame(theme) {
    setError('')
    try {
      await deleteCustomFrame(theme)
      reloadFrames()
    } catch (err) {
      setError(err.message)
    }
  }

  if (loading) return null

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-6 py-20 text-center">
        <p className="text-4xl">📚</p>
        <h1 className="mt-3 font-serif text-3xl">My Creations</h1>
        <p className="mt-2 text-cocoa/70">
          Masuk untuk menyimpan foto selamanya (tanpa batas 3 hari) dan membuat frame sendiri.
        </p>
        <Link to="/login?next=/my" className="btn-primary mt-8">
          Masuk / Daftar
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="text-center">
        <h1 className="font-serif text-4xl md:text-5xl">My Creations</h1>
        <p className="mt-2 text-cocoa/70">@{displayName(user, profile)}</p>
      </div>

      <div className="mx-auto mt-8 flex max-w-xs rounded-full bg-white p-1">
        {[
          ['photos', `Foto${items ? ` (${items.length})` : ''}`],
          ['frames', `Frame-ku (${frames.length})`],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex-1 rounded-full py-2 text-sm font-semibold transition ${
              tab === id ? 'bg-ink text-cream' : 'text-cocoa'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <p className="mx-auto mt-6 max-w-md rounded-2xl bg-blush px-4 py-3 text-center text-sm">{error}</p>}

      {/* ===== Foto ===== */}
      {tab === 'photos' && (
        <>
          {items === null && <p className="mt-16 text-center text-cocoa/60">Memuat…</p>}
          {items?.length === 0 && (
            <div className="mt-16 text-center">
              <p className="text-cocoa/70">Belum ada foto tersimpan.</p>
              <p className="mt-1 text-sm text-cocoa/60">
                Setelah foto, klik <strong>💾 Simpan ke My Creations</strong> di halaman hasil.
              </p>
              <Link to="/studio" className="btn-primary mt-6">
                📸 Mulai Foto
              </Link>
            </div>
          )}
          {items?.length > 0 && (
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((item) => (
                <div key={item.id} className="flex flex-col rounded-3xl bg-white p-3 shadow-sm">
                  <Link to={`/s/${item.share_token}`} className="flex h-64 items-center justify-center">
                    <img
                      src={publicUrl('creations', item.image_path)}
                      alt="Foto"
                      loading="lazy"
                      className="max-h-full max-w-full rounded-md shadow"
                    />
                  </Link>
                  <p className="mt-3 text-xs text-cocoa/60">{formatDateTime(item.created_at)}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <a
                      href={publicUrl('creations', item.image_path, { download: `ruang-frame-${item.share_token}.jpg` })}
                      className="flex-1 rounded-full bg-ink py-1.5 text-center text-xs font-semibold text-cream"
                    >
                      ⬇ Download
                    </a>
                    <DeleteButton onConfirm={() => removeCreation(item)} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ===== Frame-ku ===== */}
      {tab === 'frames' && (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          <Link
            to="/frames/new"
            className="flex min-h-72 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-cocoa/20 text-center hover:bg-white"
          >
            <span className="text-4xl">＋</span>
            <span className="mt-2 text-sm font-semibold">Buat frame baru</span>
          </Link>
          {frames.map(({ theme, layout }) => (
            <div key={theme.id} className="flex flex-col rounded-3xl bg-white p-3 shadow-sm">
              <div className="flex h-64 items-center justify-center rounded-xl bg-[repeating-conic-gradient(#eee_0_25%,#fff_0_50%)] bg-[length:16px_16px]">
                <img src={theme.image.src} alt={theme.name} className="max-h-full max-w-full" />
              </div>
              <p className="mt-3 truncate text-sm font-semibold">{theme.name}</p>
              <p className="text-xs text-cocoa/60">{layout.count} foto</p>
              <div className="mt-2 flex justify-end">
                <DeleteButton onConfirm={() => removeFrame(theme)} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
