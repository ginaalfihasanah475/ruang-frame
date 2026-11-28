import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { composeFrame, formatDate } from '../features/editor/composeFrame.js'
import { PRESETS, applyAdjustments } from '../features/editor/filters.js'
import { STICKERS, EMOJI_FONT, createSticker } from '../features/editor/stickers.js'
import { useResolvedFrame } from '../features/frames/useResolvedFrame.js'
import { useSessionStore } from '../store/sessionStore.js'
import { APP_NAME } from '../config.js'

const TITLE_IDEAS = ['A DAY TO REMEMBER', 'JUST THE TWO OF US', 'HAPPY LITTLE MOMENTS', 'MY FAVORITE PERSON', 'BESTIES']
const clamp = (v, min, max) => Math.max(min, Math.min(max, v))

function Slider({ label, value, min = -100, max = 100, step = 1, onChange, format = (v) => v }) {
  return (
    <label className="block">
      <div className="mb-1 flex justify-between text-sm">
        <span className="font-medium text-cocoa">{label}</span>
        <span className="tabular-nums text-cocoa/60">{format(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-rose"
      />
    </label>
  )
}

/** Thumbnail kecil foto pertama untuk setiap filter */
function usePresetThumbs(photo) {
  const [thumbs, setThumbs] = useState({})
  useEffect(() => {
    if (!photo) return
    let cancelled = false
    const img = new Image()
    img.onload = () => {
      if (cancelled) return
      const out = {}
      for (const p of PRESETS) {
        const c = document.createElement('canvas')
        c.width = 120
        c.height = 90
        const ctx = c.getContext('2d', { willReadFrequently: true })
        ctx.drawImage(img, 0, 0, 120, 90)
        ctx.putImageData(applyAdjustments(ctx.getImageData(0, 0, 120, 90), { preset: p.id }), 0, 0)
        out[p.id] = c.toDataURL('image/jpeg', 0.8)
      }
      setThumbs(out)
    }
    img.src = photo
    return () => {
      cancelled = true
    }
  }, [photo])
  return thumbs
}

/** Hitung ukuran preview supaya muat di area yang tersedia */
function useFitBox(wrapRef, ratio) {
  const [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el || !ratio) return
    const update = () => {
      const aw = el.clientWidth
      const ah = el.clientHeight
      const w = Math.min(aw, ah * ratio)
      setSize({ w, h: w / ratio })
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [wrapRef, ratio])
  return size
}

export default function Editor() {
  const navigate = useNavigate()
  const { photos, frame, edits, setEdits, updateSticker, removeSticker, resetEdits } = useSessionStore()
  const resolved = useResolvedFrame(frame)
  const isPng = resolved?.theme.kind === 'png'

  const [tab, setTab] = useState('filter')
  const [previewUrl, setPreviewUrl] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const presetThumbs = usePresetThumbs(photos[0])

  const wrapRef = useRef(null)
  const boxRef = useRef(null)
  const dragRef = useRef(null)
  const L = resolved?.layout
  const box = useFitBox(wrapRef, L ? L.width / L.height : 0)

  // Penjaga: harus ada foto & frame yang cocok
  useEffect(() => {
    if (!photos.length) navigate('/studio', { replace: true })
    else if (resolved === null || (resolved && resolved.layout.count !== photos.length))
      navigate('/frames', { replace: true })
  }, [photos.length, resolved, navigate])

  // Render ulang preview (tanpa stiker — stiker tampil sebagai elemen HTML supaya bisa digeser)
  const { stickers, ...look } = edits
  const lookKey = JSON.stringify(look)
  useEffect(() => {
    if (!resolved || resolved.layout.count !== photos.length) return
    let cancelled = false
    const timer = setTimeout(() => {
      const L2 = resolved.layout
      const scale = Math.min(1, 1400 / Math.max(L2.width, L2.height))
      composeFrame({ ...resolved, photos, scale, edits: JSON.parse(lookKey), withStickers: false }).then((c) => {
        if (!cancelled) setPreviewUrl(c.toDataURL('image/jpeg', 0.9))
      })
    }, 120)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [resolved, photos, lookKey])

  // ---------- Stiker ----------
  function addSticker(emoji) {
    const st = createSticker(emoji)
    st.x = clamp(0.5 + (Math.random() - 0.5) * 0.3, 0.1, 0.9)
    st.y = clamp(0.4 + (Math.random() - 0.5) * 0.3, 0.1, 0.9)
    setEdits({ stickers: [...stickers, st] })
    setSelectedId(st.id)
  }

  function onStickerDown(e, st) {
    e.preventDefault()
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    setSelectedId(st.id)
    setTab('sticker')
    dragRef.current = st.id
  }

  function onStickerMove(e) {
    if (!dragRef.current || !boxRef.current) return
    const r = boxRef.current.getBoundingClientRect()
    updateSticker(dragRef.current, {
      x: clamp((e.clientX - r.left) / r.width, 0, 1),
      y: clamp((e.clientY - r.top) / r.height, 0, 1),
    })
  }

  function onStickerUp() {
    dragRef.current = null
  }

  const selected = stickers.find((s) => s.id === selectedId)

  const tabs = [
    { id: 'filter', label: 'Filter' },
    { id: 'adjust', label: 'Atur' },
    ...(isPng ? [] : [{ id: 'text', label: 'Teks' }]),
    { id: 'sticker', label: 'Stiker' },
  ]

  return (
    <div className="flex min-h-dvh flex-col bg-cream">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4">
        <Link to="/" className="font-serif text-xl font-semibold">
          {APP_NAME}
        </Link>
        <span className="rounded-full bg-lavender px-3 py-1 text-xs font-semibold tracking-wider">PHOTO EDITOR</span>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 pb-8 md:grid-cols-[1fr_360px]">
        {/* ===== Preview ===== */}
        <div ref={wrapRef} className="flex h-[55dvh] items-center justify-center md:h-[78dvh]">
          {L && box.w > 0 && (
            <div
              ref={boxRef}
              className="relative overflow-hidden rounded-lg bg-beige shadow-2xl"
              style={{ width: box.w, height: box.h }}
              onPointerDown={() => setSelectedId(null)}
            >
              {previewUrl && (
                <img src={previewUrl} alt="Preview" draggable={false} className="h-full w-full select-none" />
              )}

              {stickers.map((st) => (
                <span
                  key={st.id}
                  onPointerDown={(e) => onStickerDown(e, st)}
                  onPointerMove={onStickerMove}
                  onPointerUp={onStickerUp}
                  onPointerCancel={onStickerUp}
                  className={`absolute cursor-move select-none rounded-lg leading-none ${
                    st.id === selectedId ? 'outline-2 outline-dashed outline-rose' : ''
                  }`}
                  style={{
                    left: `${st.x * 100}%`,
                    top: `${st.y * 100}%`,
                    fontSize: st.size * box.w,
                    fontFamily: EMOJI_FONT,
                    transform: `translate(-50%, -50%) rotate(${st.rotate}deg)`,
                    touchAction: 'none',
                  }}
                >
                  {st.emoji}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* ===== Panel ===== */}
        <aside className="flex flex-col">
          <div className="flex rounded-full bg-white p-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 rounded-full py-2 text-sm font-semibold transition ${
                  tab === t.id ? 'bg-ink text-cream' : 'text-cocoa'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-5 flex-1">
            {tab === 'filter' && (
              <div className="grid grid-cols-3 gap-3">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setEdits({ preset: p.id })}
                    className={`overflow-hidden rounded-2xl bg-white p-1.5 text-xs font-semibold transition ${
                      edits.preset === p.id ? 'ring-2 ring-rose' : 'hover:bg-beige'
                    }`}
                  >
                    {presetThumbs[p.id] ? (
                      <img src={presetThumbs[p.id]} alt={p.label} className="aspect-[4/3] w-full rounded-xl object-cover" />
                    ) : (
                      <div className="aspect-[4/3] w-full rounded-xl" style={{ background: p.swatch }} />
                    )}
                    <span className="mt-1 block">{p.label}</span>
                  </button>
                ))}
              </div>
            )}

            {tab === 'adjust' && (
              <div className="space-y-5 rounded-3xl bg-white p-5">
                <Slider label="☀️ Kecerahan" value={edits.brightness} onChange={(v) => setEdits({ brightness: v })} />
                <Slider label="◐ Kontras" value={edits.contrast} onChange={(v) => setEdits({ contrast: v })} />
                <Slider label="🎨 Saturasi" value={edits.saturation} onChange={(v) => setEdits({ saturation: v })} />
                <button
                  onClick={() => setEdits({ brightness: 0, contrast: 0, saturation: 0 })}
                  className="text-sm text-rose underline"
                >
                  Reset pengaturan
                </button>
              </div>
            )}

            {tab === 'text' && !isPng && (
              <div className="space-y-5 rounded-3xl bg-white p-5">
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-cocoa">Tulisan di frame</span>
                  <input
                    type="text"
                    maxLength={30}
                    value={edits.title ?? resolved?.theme.caption.title ?? ''}
                    onChange={(e) => setEdits({ title: e.target.value })}
                    className="w-full rounded-xl border border-beige bg-cream px-3 py-2.5 outline-none focus:border-rose"
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  {TITLE_IDEAS.map((t) => (
                    <button
                      key={t}
                      onClick={() => setEdits({ title: t })}
                      className="rounded-full bg-beige px-3 py-1 text-xs font-medium hover:bg-blush"
                    >
                      {t}
                    </button>
                  ))}
                  <button
                    onClick={() => setEdits({ title: null })}
                    className="rounded-full px-3 py-1 text-xs font-medium text-rose underline"
                  >
                    Kembalikan bawaan
                  </button>
                </div>

                <hr className="border-beige" />

                <label className="flex items-center justify-between text-sm font-medium text-cocoa">
                  Tampilkan tanggal
                  <input
                    type="checkbox"
                    checked={edits.showDate}
                    onChange={(e) => setEdits({ showDate: e.target.checked })}
                    className="h-5 w-5 accent-rose"
                  />
                </label>
                {edits.showDate && (
                  <input
                    type="text"
                    maxLength={24}
                    value={edits.dateText ?? ''}
                    placeholder={formatDate()}
                    onChange={(e) => setEdits({ dateText: e.target.value || null })}
                    className="w-full rounded-xl border border-beige bg-cream px-3 py-2.5 text-sm outline-none focus:border-rose"
                  />
                )}
                <p className="text-xs text-cocoa/60">Bisa diisi tanggal lain atau tulisan, misalnya “Wisuda 2026”.</p>
              </div>
            )}

            {tab === 'sticker' && (
              <div className="space-y-5">
                <div className="grid grid-cols-5 gap-2 rounded-3xl bg-white p-3">
                  {STICKERS.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => addSticker(emoji)}
                      className="aspect-square rounded-xl text-3xl transition hover:scale-110 hover:bg-beige"
                      style={{ fontFamily: EMOJI_FONT }}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>

                {selected ? (
                  <div className="space-y-4 rounded-3xl bg-white p-5">
                    <p className="text-sm font-semibold">
                      Stiker terpilih <span style={{ fontFamily: EMOJI_FONT }}>{selected.emoji}</span>
                    </p>
                    <Slider
                      label="Ukuran"
                      min={0.05}
                      max={0.45}
                      step={0.01}
                      value={selected.size}
                      format={(v) => `${Math.round(v * 100)}%`}
                      onChange={(v) => updateSticker(selected.id, { size: v })}
                    />
                    <Slider
                      label="Putar"
                      min={-180}
                      max={180}
                      value={selected.rotate}
                      format={(v) => `${v}°`}
                      onChange={(v) => updateSticker(selected.id, { rotate: v })}
                    />
                    <button
                      onClick={() => {
                        removeSticker(selected.id)
                        setSelectedId(null)
                      }}
                      className="text-sm font-medium text-rose"
                    >
                      🗑 Hapus stiker ini
                    </button>
                  </div>
                ) : (
                  <p className="text-center text-sm text-cocoa/60">
                    Ketuk stiker untuk menambah. Geser stiker di foto untuk memindahkan.
                  </p>
                )}

                {stickers.length > 0 && (
                  <button onClick={() => setEdits({ stickers: [] })} className="text-sm text-rose underline">
                    Hapus semua stiker
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="mt-6 flex gap-3">
            <Link to="/frames" className="btn-ghost flex-1">
              ← Frame
            </Link>
            <button onClick={() => navigate('/result')} className="btn-primary flex-[2]">
              Selesai ✓
            </button>
          </div>
          <button
            onClick={() => {
              resetEdits()
              setSelectedId(null)
            }}
            className="mt-3 text-center text-xs text-cocoa/60 underline"
          >
            Reset semua editan
          </button>
        </aside>
      </main>
    </div>
  )
}
