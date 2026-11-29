import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { getRoom, joinRoom, getMembership, buildGroupPhotos } from '../features/room/roomApi.js'
import { useSessionStore } from '../store/sessionStore.js'
import { useAuth, displayName } from '../features/auth/AuthProvider.jsx'

const POLL_MS = 4000 // cek perkembangan room tiap 4 detik

export default function RoomPage() {
  const { code: rawCode } = useParams()
  const code = rawCode.toUpperCase()
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const { resetSession, setShotCount, setPhotos } = useSessionStore()

  const [room, setRoom] = useState(undefined) // undefined = memuat, null = tidak ada
  const [membership, setMembership] = useState(() => getMembership(code))
  const [name, setName] = useState(user ? displayName(user, profile) : '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  const inviteUrl = `${window.location.origin}/room/${code}`

  const refresh = useCallback(async () => {
    try {
      setRoom(await getRoom(code))
    } catch (err) {
      setError(err.message)
      setRoom((r) => r ?? null)
    }
  }, [code])

  const members = room?.members ?? []
  const submittedCount = members.filter((m) => m.submitted).length
  const allDone = members.length > 1 && submittedCount === members.length && members.length === room?.max_people

  // Muat pertama kali + cek berkala sampai semua anggota selesai foto
  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => {
    if (!room || allDone) return
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') refresh()
    }, POLL_MS)
    return () => clearInterval(t)
  }, [room, allDone, refresh])

  async function join(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await joinRoom(code, name.trim())
      setMembership(getMembership(code))
      await refresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function takePhotos() {
    navigate(`/studio?room=${code}&shots=${room.shot_count}`)
  }

  async function combine() {
    setBusy(true)
    setError('')
    try {
      const latest = await getRoom(code)
      const photos = await buildGroupPhotos(latest)
      resetSession()
      setShotCount(latest.shot_count)
      setPhotos(photos)
      navigate('/frames')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // abaikan
    }
  }

  async function share() {
    try {
      await navigator.share({ title: 'Foto bareng di Ruang Frame', text: `Yuk foto bareng! Kode room: ${code}`, url: inviteUrl })
    } catch {
      // dibatalkan
    }
  }

  // ---------- Tampilan ----------
  if (room === undefined) {
    return (
      <div className="grid min-h-[60dvh] place-items-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blush border-t-rose" />
      </div>
    )
  }

  if (room === null) {
    return (
      <div className="mx-auto max-w-md px-6 py-20 text-center">
        <p className="text-5xl">🚪</p>
        <h1 className="mt-3 font-serif text-3xl">Room tidak ditemukan</h1>
        <p className="mt-2 text-cocoa/70">Kode {code} salah atau room sudah lewat 24 jam.</p>
        {error && <p className="mt-3 text-sm text-rose">{error}</p>}
        <Link to="/room" className="btn-primary mt-8">
          Buat Room Baru
        </Link>
      </div>
    )
  }

  const me = membership && members.find((m) => m.slot === membership.slot)
  const isFull = members.length >= room.max_people
  const canShare = typeof navigator.share === 'function'

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="text-center">
        <p className="text-sm font-semibold tracking-widest text-cocoa/60">ROOM FOTO BARENG</p>
        <h1 className="mt-1 font-mono text-5xl font-bold tracking-[0.2em] md:text-6xl">{code}</h1>
        <p className="mt-2 text-sm text-cocoa/70">
          {room.max_people} orang · {room.shot_count} foto per orang · berlaku 24 jam
        </p>
      </div>

      {error && <p className="mx-auto mt-6 max-w-md rounded-2xl bg-blush px-4 py-3 text-center text-sm">{error}</p>}

      <div className="mt-10 grid gap-6 md:grid-cols-[1fr_320px]">
        {/* ===== Anggota & aksi ===== */}
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: room.max_people }, (_, slot) => {
              const m = members.find((x) => x.slot === slot)
              const isMe = m && membership?.slot === m.slot
              return (
                <div
                  key={slot}
                  className={`flex items-center gap-3 rounded-3xl p-4 ${m ? 'bg-white shadow-sm' : 'border-2 border-dashed border-cocoa/15'} ${
                    isMe ? 'ring-2 ring-rose' : ''
                  }`}
                >
                  <div
                    className={`grid h-12 w-12 shrink-0 place-items-center rounded-full text-lg font-bold ${
                      m ? 'bg-blush' : 'bg-beige text-cocoa/40'
                    }`}
                  >
                    {m ? m.name.charAt(0).toUpperCase() : '?'}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {m ? m.name : 'Menunggu…'} {isMe && <span className="text-xs text-rose">(kamu)</span>}
                    </p>
                    <p className="text-xs text-cocoa/60">
                      {!m ? 'Belum bergabung' : m.submitted ? '✓ Sudah foto' : '⏳ Belum foto'}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Belum gabung */}
          {!me && !isFull && (
            <form onSubmit={join} className="space-y-3 rounded-[2rem] bg-white p-6 shadow-sm">
              <h2 className="font-serif text-2xl">Gabung ke room ini</h2>
              <input
                value={name}
                maxLength={20}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama kamu"
                required
                className="w-full rounded-xl border border-beige bg-cream px-4 py-3 outline-none focus:border-rose"
              />
              <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-50">
                {busy ? 'Bergabung…' : 'Gabung 👋'}
              </button>
            </form>
          )}
          {!me && isFull && (
            <p className="rounded-3xl bg-beige p-5 text-center text-sm">Room ini sudah penuh. Kamu bisa membuat room baru.</p>
          )}

          {/* Sudah gabung */}
          {me && (
            <div className="space-y-3 rounded-[2rem] bg-white p-6 shadow-sm">
              {me.submitted ? (
                <>
                  <p className="font-semibold">✓ Fotomu sudah terkirim</p>
                  <button onClick={takePhotos} className="text-sm text-rose underline">
                    Ulangi fotoku
                  </button>
                </>
              ) : (
                <button onClick={takePhotos} className="btn-primary w-full py-4 text-base">
                  📸 Ambil Fotoku ({room.shot_count} foto)
                </button>
              )}
            </div>
          )}

          {/* Gabungkan */}
          <div className="rounded-[2rem] bg-linear-to-br from-blush to-lavender p-6 text-center">
            <p className="text-sm text-cocoa/80">
              {submittedCount} dari {room.max_people} orang sudah foto
              {!allDone && submittedCount < room.max_people && ' · halaman ini update otomatis'}
            </p>
            <button
              onClick={combine}
              disabled={submittedCount < 2 || busy}
              className="btn-primary mt-4 w-full disabled:opacity-40"
            >
              {busy ? 'Menggabungkan…' : '✨ Gabungkan & Pilih Frame'}
            </button>
            {submittedCount >= 2 && !allDone && (
              <p className="mt-2 text-xs text-cocoa/70">Belum semua foto. Tunggu dulu, atau gabungkan yang sudah ada.</p>
            )}
            {submittedCount < 2 && <p className="mt-2 text-xs text-cocoa/70">Minimal 2 orang sudah foto.</p>}
          </div>
        </div>

        {/* ===== Undangan ===== */}
        <aside className="h-fit rounded-[2rem] bg-white p-6 text-center shadow-sm">
          <h2 className="font-serif text-2xl">Ajak teman</h2>
          <p className="mt-1 text-sm text-cocoa/70">Scan QR atau kirim link ini</p>
          <div className="mx-auto mt-4 w-fit rounded-2xl bg-cream p-3">
            <QRCodeSVG value={inviteUrl} size={180} level="M" marginSize={1} fgColor="#2e2520" bgColor="#fbf7f1" />
          </div>
          <p className="mt-3 break-all text-xs text-cocoa/60">{inviteUrl}</p>
          <div className="mt-4 flex gap-2">
            <button onClick={copy} className="btn-ghost flex-1 py-2.5 text-sm">
              {copied ? '✓ Tersalin' : 'Salin Link'}
            </button>
            {canShare && (
              <button onClick={share} className="btn-primary flex-1 py-2.5 text-sm">
                Bagikan
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
