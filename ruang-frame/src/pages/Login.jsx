import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { useAuth, displayName } from '../features/auth/AuthProvider.jsx'

function friendlyAuthError(msg = '') {
  if (/invalid login credentials/i.test(msg)) return 'Email atau password salah.'
  if (/already registered|already been registered/i.test(msg)) return 'Email ini sudah terdaftar. Silakan masuk.'
  if (/at least 6 characters/i.test(msg)) return 'Password minimal 6 karakter.'
  if (/email not confirmed/i.test(msg)) return 'Email belum dikonfirmasi. Cek kotak masuk (atau folder spam) emailmu.'
  if (/rate limit/i.test(msg)) return 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.'
  if (/invalid email|unable to validate email/i.test(msg)) return 'Format email tidak valid.'
  if (/database error saving new user/i.test(msg)) return 'Username mungkin sudah dipakai. Coba username lain.'
  return msg
}

export default function Login() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next') || '/my'
  const { user, profile, signOut } = useAuth()

  const [mode, setMode] = useState('login') // login | signup
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    setInfo('')
    if (!isSupabaseConfigured) return setError('Supabase belum terhubung.')

    setBusy(true)
    try {
      if (mode === 'signup') {
        const uname = username.trim().toLowerCase()
        if (!/^[a-z0-9_.]{3,20}$/.test(uname)) {
          throw new Error('Username 3–20 karakter: huruf kecil, angka, titik, atau garis bawah.')
        }
        const { data: taken } = await supabase.from('profiles').select('id').eq('username', uname).maybeSingle()
        if (taken) throw new Error('Username sudah dipakai. Coba yang lain.')

        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { username: uname } },
        })
        if (err) throw err
        if (!data.session) {
          setInfo('Akun dibuat! Cek emailmu untuk konfirmasi, lalu masuk.')
          setMode('login')
          return
        }
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (err) throw err
      }
      navigate(next, { replace: true })
    } catch (err) {
      setError(friendlyAuthError(err.message))
    } finally {
      setBusy(false)
    }
  }

  if (user) {
    return (
      <div className="mx-auto max-w-sm px-6 py-20 text-center">
        <p className="text-4xl">👋</p>
        <h1 className="mt-3 font-serif text-3xl">Hai, {displayName(user, profile)}!</h1>
        <p className="mt-2 text-sm text-cocoa/70">Kamu sudah masuk.</p>
        <div className="mt-8 flex flex-col gap-3">
          <Link to="/my" className="btn-primary">
            Lihat My Creations
          </Link>
          <button onClick={signOut} className="btn-ghost">
            Keluar
          </button>
        </div>
      </div>
    )
  }

  const inputCls = 'w-full rounded-xl border border-beige bg-white px-4 py-3 outline-none focus:border-rose'

  return (
    <div className="mx-auto max-w-sm px-6 py-14">
      <h1 className="text-center font-serif text-4xl">{mode === 'login' ? 'Welcome back' : 'Buat akun'}</h1>
      <p className="mt-2 text-center text-sm text-cocoa/70">
        Akun bersifat opsional — untuk menyimpan foto selamanya & membuat frame sendiri.
      </p>

      <div className="mt-8 flex rounded-full bg-white p-1">
        {[
          ['login', 'Masuk'],
          ['signup', 'Daftar'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setMode(id)
              setError('')
            }}
            className={`flex-1 rounded-full py-2 text-sm font-semibold transition ${
              mode === id ? 'bg-ink text-cream' : 'text-cocoa'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-6 space-y-3">
        {mode === 'signup' && (
          <input
            className={inputCls}
            placeholder="Username (contoh: dinda.cute)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
          />
        )}
        <input
          className={inputCls}
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
        <input
          className={inputCls}
          type="password"
          placeholder="Password (min. 6 karakter)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          minLength={6}
          required
        />

        {error && <p className="rounded-xl bg-blush px-4 py-2 text-sm">{error}</p>}
        {info && <p className="rounded-xl bg-sage px-4 py-2 text-sm">{info}</p>}

        <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-50">
          {busy ? 'Tunggu sebentar…' : mode === 'login' ? 'Masuk' : 'Daftar'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-cocoa/60">
        Mau langsung foto?{' '}
        <Link to="/studio" className="font-semibold text-rose underline">
          Lanjut tanpa akun
        </Link>
      </p>
    </div>
  )
}
