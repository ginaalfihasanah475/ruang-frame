import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useCamera } from '../features/camera/useCamera.js'
import { beep, shutter } from '../features/camera/sound.js'
import { useSessionStore } from '../store/sessionStore.js'
import { APP_NAME } from '../config.js'
import { submitRoomPhotos } from '../features/room/roomApi.js'

const SHOT_OPTIONS = [3, 4, 6]
const TIMER_OPTIONS = [3, 5, 10]
const PAUSE_BETWEEN_SHOTS = 1200 // jeda ganti gaya (ms)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function OptionGroup({ label, options, value, onChange, format = (v) => v }) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold tracking-wider text-cocoa/60 uppercase">{label}</p>
      <div className="flex gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`flex-1 rounded-2xl px-3 py-2.5 text-sm font-semibold transition ${
              value === opt ? 'bg-ink text-cream shadow' : 'bg-white text-cocoa hover:bg-beige'
            }`}
          >
            {format(opt)}
          </button>
        ))}
      </div>
    </div>
  )
}

function Toggle({ label, checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex items-center justify-between rounded-2xl bg-white px-4 py-2.5 text-sm font-medium text-cocoa"
    >
      {label}
      <span className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-rose' : 'bg-beige'}`}>
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
            checked ? 'left-[22px]' : 'left-0.5'
          }`}
        />
      </span>
    </button>
  )
}

export default function Studio() {
  const navigate = useNavigate()
  const cam = useCamera()

  const {
    shotCount, timer, mirror, sound, photos,
    setShotCount, setTimer, setMirror, setSound,
    addPhoto, replacePhoto, resetPhotos,
  } = useSessionStore()

  const [phase, setPhase] = useState('setup') // setup | shooting | review
  const [countdown, setCountdown] = useState(null)
  const [currentShot, setCurrentShot] = useState(0)
  const [flash, setFlash] = useState(false)

  // Mode "Foto Bareng": /studio?room=KODE&shots=4
  const [params] = useSearchParams()
  const roomCode = params.get('room')
  const roomShots = Number(params.get('shots'))
  const [sending, setSending] = useState(null) // null | { done, total } | { error }

  const runRef = useRef(0) // id sesi; berubah = sesi lama dibatalkan
  const mirrorActive = mirror && cam.facingMode === 'user'

  // Batalkan hitung mundur kalau user meninggalkan halaman
  useEffect(() => () => { runRef.current++ }, [])

  // Mode room: mulai dari kosong dengan jumlah foto sesuai room.
  // Mode biasa: kalau baru kembali dari halaman frame dan foto sudah lengkap, langsung tampilkan review.
  useEffect(() => {
    if (roomCode) {
      resetPhotos()
      if ([3, 4, 6].includes(roomShots)) setShotCount(roomShots)
    } else if (photos.length > 0 && photos.length === shotCount) {
      setPhase('review')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function sendToRoom() {
    setSending({ done: 0, total: photos.length })
    try {
      await submitRoomPhotos(roomCode, photos, (done, total) => setSending({ done, total }))
      resetPhotos()
      navigate(`/room/${roomCode}`)
    } catch (err) {
      setSending({ error: err.message })
    }
  }

  // Video sempat disembunyikan di tahap review -> jalankan lagi
  const { resume } = cam
  useEffect(() => {
    if (phase !== 'review') resume()
  }, [phase, resume])

  async function countdownAndCapture(runId) {
    for (let n = timer; n > 0; n--) {
      if (runRef.current !== runId) return null
      setCountdown(n)
      if (sound) beep(n === 1 ? 1320 : 880)
      await sleep(1000)
    }
    if (runRef.current !== runId) return null
    setCountdown(null)

    const photo = cam.capture({ mirror: mirrorActive })
    if (sound) shutter()
    setFlash(true)
    setTimeout(() => setFlash(false), 200)
    return photo
  }

  async function startSession() {
    if (cam.status !== 'ready') return
    const runId = ++runRef.current
    resetPhotos()
    setPhase('shooting')

    for (let i = 0; i < shotCount; i++) {
      setCurrentShot(i)
      const photo = await countdownAndCapture(runId)
      if (!photo) return
      addPhoto(photo)
      if (i < shotCount - 1) await sleep(PAUSE_BETWEEN_SHOTS)
    }
    if (runRef.current === runId) {
      await sleep(400)
      setPhase('review')
    }
  }

  async function retake(index) {
    const runId = ++runRef.current
    setCurrentShot(index)
    setPhase('shooting')
    await sleep(300) // beri waktu video tampil lagi
    const photo = await countdownAndCapture(runId)
    if (!photo) return
    replacePhoto(index, photo)
    await sleep(500)
    if (runRef.current === runId) setPhase('review')
  }

  function cancel() {
    runRef.current++
    setCountdown(null)
    resetPhotos()
    setPhase('setup')
  }

  // Tekan Spasi / Enter untuk mulai (praktis saat di booth pameran)
  const startRef = useRef(startSession)
  startRef.current = startSession
  useEffect(() => {
    function onKey(e) {
      if (phase === 'setup' && (e.code === 'Space' || e.key === 'Enter')) {
        e.preventDefault()
        startRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase])

  const slots = Array.from({ length: shotCount }, (_, i) => photos[i] ?? null)

  return (
    <div className="min-h-dvh bg-cream">
      {/* Header */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link to="/" className="font-serif text-xl font-semibold">
          {APP_NAME}
        </Link>
        <span className="rounded-full bg-blush px-3 py-1 text-xs font-semibold tracking-wider">
          {phase === 'review' ? 'REVIEW' : 'PHOTO STUDIO'}
        </span>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 pb-10 md:grid-cols-[1fr_300px]">
        {/* ===== Kamera ===== */}
        <section className={phase === 'review' ? 'hidden' : ''}>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-ink shadow-xl">
            <video
              ref={cam.videoRef}
              autoPlay
              playsInline
              muted
              className={`h-full w-full object-cover ${mirrorActive ? '-scale-x-100' : ''}`}
            />

            {cam.status === 'starting' && (
              <div className="absolute inset-0 grid place-items-center text-cream/80">Membuka kamera…</div>
            )}

            {cam.status === 'error' && (
              <div className="absolute inset-0 grid place-items-center p-6 text-center text-cream">
                <div>
                  <p className="text-4xl">📷</p>
                  <p className="mt-3 max-w-sm text-sm">{cam.error}</p>
                  <button onClick={cam.retry} className="mt-5 rounded-full bg-cream px-5 py-2 text-sm font-semibold text-ink">
                    Coba Lagi
                  </button>
                </div>
              </div>
            )}

            {phase === 'shooting' && (
              <span className="absolute left-4 top-4 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold backdrop-blur">
                Foto {currentShot + 1} / {shotCount}
              </span>
            )}

            {countdown !== null && (
              <div className="absolute inset-0 grid place-items-center">
                <span key={countdown} className="animate-pop font-serif text-[9rem] leading-none text-white drop-shadow-lg md:text-[12rem]">
                  {countdown}
                </span>
              </div>
            )}

            <div className={`pointer-events-none absolute inset-0 bg-white transition-opacity duration-200 ${flash ? 'opacity-90' : 'opacity-0'}`} />

            {cam.canSwitch && phase === 'setup' && (
              <button
                onClick={cam.toggleFacing}
                className="absolute right-4 top-4 rounded-full bg-white/80 px-3 py-2 text-sm backdrop-blur"
                title="Ganti kamera"
              >
                🔄
              </button>
            )}
          </div>

          {/* Tombol aksi di bawah kamera */}
          <div className="mt-5 flex items-center justify-center gap-4">
            {phase === 'setup' && (
              <button
                onClick={startSession}
                disabled={cam.status !== 'ready'}
                className="group grid h-20 w-20 place-items-center rounded-full border-4 border-ink bg-white transition disabled:opacity-40"
                aria-label="Mulai sesi foto"
              >
                <span className="h-14 w-14 rounded-full bg-rose transition group-hover:scale-90" />
              </button>
            )}
            {phase === 'shooting' && (
              <button onClick={cancel} className="btn-ghost">
                Batal
              </button>
            )}
          </div>
          {phase === 'setup' && (
            <p className="mt-2 text-center text-xs text-cocoa/60">Tekan tombol atau Spasi untuk mulai</p>
          )}
        </section>

        {/* ===== Panel samping: pengaturan / progres ===== */}
        {phase !== 'review' && (
          <aside className="flex flex-col gap-4">
            {phase === 'setup' ? (
              <>
                {roomCode ? (
                  <div className="rounded-2xl bg-lavender px-4 py-3 text-sm">
                    👯 <strong>Foto Bareng</strong> · room {roomCode}
                    <br />
                    <span className="text-cocoa/70">{shotCount} foto, nanti digabung dengan temanmu</span>
                  </div>
                ) : (
                  <OptionGroup label="Jumlah foto" options={SHOT_OPTIONS} value={shotCount} onChange={setShotCount} />
                )}
                <OptionGroup label="Timer" options={TIMER_OPTIONS} value={timer} onChange={setTimer} format={(v) => `${v} dtk`} />
                <Toggle label="Efek mirror" checked={mirror} onChange={setMirror} />
                <Toggle label="Suara" checked={sound} onChange={setSound} />
              </>
            ) : (
              <p className="text-sm font-semibold text-cocoa">Bergaya! Ganti pose tiap foto ✨</p>
            )}

            {/* Thumbnail hasil sementara */}
            <div className="grid grid-cols-3 gap-2 md:grid-cols-2">
              {slots.map((p, i) => (
                <div
                  key={i}
                  className={`aspect-[4/3] overflow-hidden rounded-xl bg-beige ${
                    phase === 'shooting' && i === currentShot ? 'ring-2 ring-rose' : ''
                  }`}
                >
                  {p && <img src={p} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />}
                </div>
              ))}
            </div>
          </aside>
        )}

        {/* ===== Review ===== */}
        {phase === 'review' && (
          <section className="md:col-span-2">
            <div className="text-center">
              <h1 className="font-serif text-4xl">Review Your Photos</h1>
              <p className="mt-2 text-cocoa/70">Kurang pas? Ulangi foto tertentu saja.</p>
            </div>

            <div className={`mx-auto mt-8 grid max-w-4xl gap-4 ${shotCount === 4 ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-3'}`}>
              {photos.map((p, i) => (
                <div key={i} className="group relative overflow-hidden rounded-2xl bg-white p-2 shadow">
                  <img src={p} alt={`Foto ${i + 1}`} className="aspect-[4/3] w-full rounded-xl object-cover" />
                  <div className="mt-2 flex items-center justify-between px-1">
                    <span className="text-xs font-semibold text-cocoa/60">#{i + 1}</span>
                    <button onClick={() => retake(i)} className="rounded-full bg-beige px-3 py-1 text-xs font-semibold hover:bg-blush">
                      ↺ Ulangi
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <button onClick={cancel} className="btn-ghost">
                Ulang Semua
              </button>
              {roomCode ? (
                <button onClick={sendToRoom} disabled={Boolean(sending && !sending.error)} className="btn-primary disabled:opacity-60">
                  {sending && !sending.error ? `Mengirim ${sending.done}/${sending.total}…` : 'Kirim ke Room ✓'}
                </button>
              ) : (
                <button onClick={() => navigate('/frames')} className="btn-primary">
                  Lanjut Pilih Frame →
                </button>
              )}
            </div>
            {sending?.error && <p className="mt-4 text-center text-sm text-rose">{sending.error}</p>}
          </section>
        )}
      </main>
    </div>
  )
}
