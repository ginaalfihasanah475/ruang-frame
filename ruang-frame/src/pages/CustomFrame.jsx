import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthProvider.jsx'
import { analyzePngFile, saveCustomFrame } from '../features/frames/dbFrames.js'
import { composeFrame } from '../features/editor/composeFrame.js'
import { useSessionStore } from '../store/sessionStore.js'

const SUPPORTED_COUNTS = [3, 4, 6]

export default function CustomFrame() {
  const navigate = useNavigate()
  const { user, loading } = useAuth()
  const photos = useSessionStore((s) => s.photos)

  const [file, setFile] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [preview, setPreview] = useState(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  // Bersihkan object URL saat ganti file / keluar halaman
  useEffect(() => () => analysis?.objectUrl && URL.revokeObjectURL(analysis.objectUrl), [analysis])

  // Preview frame + foto sesi (atau kotak placeholder)
  useEffect(() => {
    if (!analysis?.slots.length) {
      setPreview(null)
      return
    }
    const layout = { id: 'png', count: analysis.slots.length, width: analysis.width, height: analysis.height, slots: analysis.slots }
    const scale = Math.min(1, 900 / Math.max(analysis.width, analysis.height))
    const usePhotos = photos.length === layout.count ? photos : []
    composeFrame({ theme: { kind: 'png', image: analysis.image }, layout, photos: usePhotos, scale }).then((c) =>
      setPreview(c.toDataURL('image/jpeg', 0.85)),
    )
  }, [analysis, photos])

  async function pick(f) {
    if (!f) return
    setError('')
    setAnalysis(null)
    setFile(f)
    setName(f.name.replace(/\.png$/i, '').replace(/[-_]+/g, ' ').slice(0, 30))
    try {
      setAnalysis(await analyzePngFile(f))
    } catch (err) {
      setError(err.message)
    }
  }

  async function save() {
    setSaving(true)
    setError('')
    try {
      await saveCustomFrame({ file, analysis, name, userId: user.id })
      navigate('/frames?category=custom')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return null

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-6 py-20 text-center">
        <p className="text-4xl">🖼️</p>
        <h1 className="mt-3 font-serif text-3xl">Buat Frame Sendiri</h1>
        <p className="mt-2 text-cocoa/70">Masuk dulu supaya frame-mu tersimpan di akunmu.</p>
        <Link to="/login?next=/frames/new" className="btn-primary mt-8">
          Masuk / Daftar
        </Link>
      </div>
    )
  }

  const count = analysis?.slots.length ?? 0
  const supported = SUPPORTED_COUNTS.includes(count)

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="text-center">
        <h1 className="font-serif text-4xl">Buat Frame Sendiri</h1>
        <p className="mt-2 text-cocoa/70">Upload desain PNG dengan bagian foto yang transparan (bolong).</p>
      </div>

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        {/* Upload + preview */}
        <div>
          <label
            onDragOver={(e) => {
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragOver(false)
              pick(e.dataTransfer.files?.[0])
            }}
            className={`flex min-h-[420px] cursor-pointer flex-col items-center justify-center rounded-[2rem] border-2 border-dashed p-6 text-center transition ${
              dragOver ? 'border-rose bg-blush/40' : 'border-cocoa/20 bg-white hover:bg-beige/40'
            }`}
          >
            <input type="file" accept="image/png" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
            {preview ? (
              <img src={preview} alt="Preview frame" className="max-h-[60dvh] max-w-full rounded-lg shadow-xl" />
            ) : (
              <>
                <p className="text-5xl">⬆️</p>
                <p className="mt-3 font-semibold">Klik atau seret file PNG ke sini</p>
                <p className="mt-1 text-sm text-cocoa/60">Maksimal 5 MB</p>
              </>
            )}
          </label>
          {preview && <p className="mt-2 text-center text-xs text-cocoa/60">Klik gambar untuk ganti file</p>}
        </div>

        {/* Info + simpan */}
        <div className="flex flex-col gap-4">
          {analysis && (
            <div className={`rounded-2xl px-4 py-3 text-sm ${count && supported ? 'bg-sage' : 'bg-blush'}`}>
              {count === 0 && '❌ Tidak ada lubang foto yang terdeteksi. Pastikan bagian foto benar-benar transparan dan tidak menyentuh tepi gambar.'}
              {count > 0 && supported && `✓ Terdeteksi ${count} lubang foto. Frame ini akan muncul saat sesi ${count} foto.`}
              {count > 0 && !supported &&
                `⚠️ Terdeteksi ${count} lubang foto. Sesi foto hanya mendukung 3, 4, atau 6 foto, jadi frame ini tidak akan bisa dipakai.`}
            </div>
          )}

          {error && <p className="rounded-2xl bg-blush px-4 py-3 text-sm">{error}</p>}

          <label className="block">
            <span className="mb-1 block text-sm font-medium">Nama frame</span>
            <input
              value={name}
              maxLength={30}
              onChange={(e) => setName(e.target.value)}
              placeholder="contoh: Pink Ribbon"
              className="w-full rounded-xl border border-beige bg-white px-4 py-3 outline-none focus:border-rose"
            />
          </label>

          <button
            onClick={save}
            disabled={!analysis || !supported || saving}
            className="btn-primary disabled:opacity-40"
          >
            {saving ? 'Menyimpan…' : 'Simpan Frame'}
          </button>
          <p className="text-xs text-cocoa/60">Frame hanya bisa dilihat dan dipakai olehmu.</p>

          <div className="mt-2 rounded-3xl bg-white p-5 text-sm text-cocoa/80">
            <p className="mb-2 font-semibold text-ink">Tips desain di Canva</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Ukuran strip: 1200 × 3600 px · grid: 2400 × 2400 px</li>
              <li>Hapus warna latar halaman, kosongkan bagian foto</li>
              <li>Lubang foto sebaiknya persegi panjang mendatar (4:3)</li>
              <li>Jangan biarkan lubang menyentuh tepi gambar</li>
              <li>Download → PNG → centang “Transparent background”</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
