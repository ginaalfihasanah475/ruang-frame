import { Link } from 'react-router-dom'
import { APP_NAME, APP_TAGLINE } from '../config.js'
import SupabaseStatus from '../components/SupabaseStatus.jsx'

const categories = [
  { id: 'cute', name: 'Cute & Lovely', color: 'bg-blush' },
  { id: 'street', name: 'Cool & Street', color: 'bg-ink text-cream' },
  { id: 'minimal', name: 'Calm & Minimalist', color: 'bg-sage' },
  { id: 'luxury', name: 'Luxury & Elegant', color: 'bg-beige' },
  { id: 'editorial', name: 'Typography & Editorial', color: 'bg-lavender' },
  { id: 'seasonal', name: 'Seasonal Edition', color: 'bg-rose text-white' },
]

const steps = [
  { no: '01', title: 'Ready?', text: 'Pilih jumlah foto dan timer.' },
  { no: '02', title: '3… 2… 1…', text: 'Bergaya, kamera memotret otomatis.' },
  { no: '03', title: 'Choose Frame', text: 'Pasangkan dengan frame favoritmu.' },
  { no: '04', title: 'Save & Share', text: 'Unduh, cetak, atau scan QR.' },
]

// Strip foto dekoratif (placeholder sebelum ada foto contoh asli)
function PhotoStrip({ className = '', tone = 'bg-white' }) {
  return (
    <div className={`w-28 rounded-md p-2 shadow-xl ${tone} ${className}`}>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="mb-2 aspect-[4/3] rounded-sm bg-linear-to-br from-beige to-blush" />
      ))}
      <p className="text-center font-serif text-[10px] italic text-cocoa">{APP_NAME}</p>
    </div>
  )
}

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative mx-auto mt-6 max-w-6xl overflow-hidden rounded-[2rem] bg-linear-to-b from-blush/70 to-cream px-6 py-20 text-center md:py-28">
        <PhotoStrip className="absolute left-6 top-16 hidden -rotate-12 md:block" />
        <PhotoStrip className="absolute right-6 top-24 hidden rotate-12 md:block" tone="bg-ink" />

        <p className="mb-4 inline-block rounded-full bg-white/70 px-4 py-1 text-xs font-medium tracking-widest text-cocoa">
          DIGITAL PHOTOBOOTH
        </p>
        <h1 className="font-serif text-5xl font-semibold leading-tight md:text-7xl">
          Capture Your <br />
          <span className="italic text-rose">Favorite Moments</span>
        </h1>
        <p className="mx-auto mt-5 max-w-md text-cocoa/80">
          {APP_TAGLINE} Foto ala photobooth Korea langsung dari HP atau laptop, tanpa install aplikasi.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link to="/studio" className="btn-primary">
            📸 Start Photo Session
          </Link>
          <Link to="/frames" className="btn-ghost">
            Lihat Frame
          </Link>
        </div>
      </section>

      {/* Cara kerja */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="mb-8 text-center font-serif text-3xl">How it works</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <div key={s.no} className="rounded-3xl bg-white p-6 shadow-sm">
              <span className="text-sm font-semibold text-rose">{s.no}</span>
              <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-cocoa/70">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Kategori frame */}
      <section className="mx-auto max-w-6xl px-6 pb-10">
        <h2 className="mb-6 text-center font-serif text-3xl">Frame Collection</h2>
        <div className="flex flex-wrap justify-center gap-3">
          {categories.map((c) => (
            <Link
              key={c.id}
              to={`/frames?category=${c.id}`}
              className={`rounded-full px-5 py-2.5 text-sm font-medium shadow-sm transition hover:-translate-y-0.5 ${c.color}`}
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>

      {import.meta.env.DEV && <SupabaseStatus />}
    </>
  )
}
