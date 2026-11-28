import { Link } from 'react-router-dom'
import ComingSoon from '../components/ComingSoon.jsx'
import { useSessionStore } from '../store/sessionStore.js'

export default function Gallery() {
  const photos = useSessionStore((s) => s.photos)

  return (
    <>
      {photos.length > 0 && (
        <div className="mx-auto mt-10 max-w-3xl px-6 text-center">
          <p className="font-semibold">📸 {photos.length} foto kamu sudah siap</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {photos.map((p, i) => (
              <img key={i} src={p} alt={`Foto ${i + 1}`} className="h-20 rounded-lg object-cover shadow" />
            ))}
          </div>
          <Link to="/studio" className="mt-3 inline-block text-sm text-rose underline">
            ← Kembali ke studio
          </Link>
        </div>
      )}
      <ComingSoon title="Frame Gallery" step={3}>
        Koleksi frame per kategori dan mood akan tampil di sini.
      </ComingSoon>
    </>
  )
}
