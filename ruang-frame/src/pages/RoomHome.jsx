import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createRoom } from '../features/room/roomApi.js'
import { useAuth, displayName } from '../features/auth/AuthProvider.jsx'

function Choice({ options, value, onChange, format = (v) => v }) {
  return (
    <div className="flex gap-2">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={`flex-1 rounded-2xl py-2.5 text-sm font-semibold transition ${
            value === opt ? 'bg-ink text-cream shadow' : 'bg-cream text-cocoa hover:bg-beige'
          }`}
        >
          {format(opt)}
        </button>
      ))}
    </div>
  )
}

export default function RoomHome() {
  const navigate = useNavigate()
  const { user, profile } = useAuth()

  const [name, setName] = useState(user ? displayName(user, profile) : '')
  const [people, setPeople] = useState(2)
  const [shots, setShots] = useState(4)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function create(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const newCode = await createRoom({ name: name.trim(), maxPeople: people, shotCount: shots })
      navigate(`/room/${newCode}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function join(e) {
    e.preventDefault()
    const c = code.trim().toUpperCase()
    if (c.length === 6) navigate(`/room/${c}`)
    else setError('Kode room terdiri dari 6 karakter.')
  }

  const inputCls = 'w-full rounded-xl border border-beige bg-cream px-4 py-3 outline-none focus:border-rose'

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="text-center">
        <p className="text-5xl">👯</p>
        <h1 className="mt-3 font-serif text-4xl md:text-5xl">Foto Bareng</h1>
        <p className="mx-auto mt-2 max-w-lg text-cocoa/70">
          Jauh tapi tetap satu frame. Buat room, kirim link ke teman, foto di HP masing-masing — nanti semua digabung jadi satu.
        </p>
      </div>

      {error && <p className="mx-auto mt-6 max-w-md rounded-2xl bg-blush px-4 py-3 text-center text-sm">{error}</p>}

      <div className="mt-10 grid gap-6 md:grid-cols-[1.3fr_1fr]">
        {/* Buat room */}
        <form onSubmit={create} className="space-y-5 rounded-[2rem] bg-white p-6 shadow-sm">
          <h2 className="font-serif text-2xl">Buat Room</h2>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Nama kamu</span>
            <input className={inputCls} value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="contoh: Dinda" required />
          </label>
          <div>
            <p className="mb-2 text-sm font-medium">Berapa orang?</p>
            <Choice options={[2, 3, 4]} value={people} onChange={setPeople} format={(v) => `${v} orang`} />
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Foto per orang</p>
            <Choice options={[3, 4, 6]} value={shots} onChange={setShots} format={(v) => `${v} foto`} />
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-50">
            {busy ? 'Membuat room…' : '✨ Buat Room'}
          </button>
        </form>

        {/* Gabung room */}
        <form onSubmit={join} className="flex flex-col gap-5 rounded-[2rem] bg-lavender/50 p-6">
          <h2 className="font-serif text-2xl">Punya kode?</h2>
          <p className="text-sm text-cocoa/70">Masukkan kode room dari temanmu, atau langsung buka link undangannya.</p>
          <input
            className={`${inputCls} text-center font-mono text-2xl uppercase tracking-[0.3em]`}
            value={code}
            maxLength={6}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="K7PQ2M"
          />
          <button type="submit" className="btn-ghost mt-auto bg-white">
            Gabung Room →
          </button>
        </form>
      </div>

      <div className="mt-10 grid gap-4 text-center text-sm sm:grid-cols-3">
        {[
          ['1', 'Buat room & bagikan link / QR'],
          ['2', 'Semua foto di HP masing-masing'],
          ['3', 'Foto digabung, pilih frame, simpan'],
        ].map(([no, text]) => (
          <div key={no} className="rounded-3xl bg-white/60 p-4">
            <span className="font-semibold text-rose">{no}</span>
            <p className="mt-1 text-cocoa/80">{text}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
