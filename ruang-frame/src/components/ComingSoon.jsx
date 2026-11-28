import { Link } from 'react-router-dom'

// Placeholder untuk halaman yang dikerjakan di langkah berikutnya
export default function ComingSoon({ title, step, children }) {
  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-xl flex-col items-center justify-center px-6 text-center">
      <span className="mb-3 rounded-full bg-lavender px-3 py-1 text-xs font-medium">Langkah {step}</span>
      <h1 className="font-serif text-4xl">{title}</h1>
      <p className="mt-3 text-cocoa/70">{children ?? 'Halaman ini sedang dibangun.'}</p>
      <Link to="/" className="btn-ghost mt-8">
        ← Kembali ke Home
      </Link>
    </div>
  )
}
