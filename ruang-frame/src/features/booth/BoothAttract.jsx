import { useNavigate } from 'react-router-dom'
import { useShowcase } from '../frames/samplePhotos.js'
import { enterFullscreen } from './booth.js'
import { APP_NAME, APP_TAGLINE } from '../../config.js'

const SHOWCASE = ['blush-hearts', 'film-400', 'noir-gold', 'lavender-dots', 'birthday-confetti']
const TILTS = [-10, 6, -3, 8, -7]

// Layar pembuka mode booth: menarik perhatian pengunjung yang lewat
export default function BoothAttract() {
  const navigate = useNavigate()
  const strips = useShowcase(SHOWCASE, 0.35)

  function start() {
    enterFullscreen()
    navigate('/studio')
  }

  return (
    <button
      onClick={start}
      className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-linear-to-b from-blush via-cream to-lavender/60 text-center"
    >
      <div className="pointer-events-none absolute inset-x-0 bottom-[-6%] flex justify-center gap-6 md:gap-10">
        {strips.map((src, i) => (
          <img
            key={i}
            src={src}
            alt=""
            className="w-24 animate-float rounded-md shadow-2xl md:w-36"
            style={{ '--r': `${TILTS[i]}deg`, animationDelay: `${i * 0.7}s` }}
          />
        ))}
      </div>

      <div className="relative -mt-40 px-6">
        <p className="mb-4 inline-block rounded-full bg-white/70 px-4 py-1 text-xs font-semibold tracking-[0.3em] text-cocoa">
          DIGITAL PHOTOBOOTH
        </p>
        <h1 className="font-serif text-6xl font-semibold md:text-8xl">{APP_NAME}</h1>
        <p className="mt-3 font-serif text-xl italic text-rose md:text-2xl">{APP_TAGLINE}</p>
        <p className="mx-auto mt-10 w-fit animate-pulse rounded-full bg-ink px-8 py-4 text-lg font-semibold text-cream shadow-xl md:text-xl">
          📸 Sentuh layar untuk mulai
        </p>
        <p className="mt-4 text-sm text-cocoa/70">Gratis · Hasil langsung ke HP-mu lewat QR</p>
      </div>
    </button>
  )
}
