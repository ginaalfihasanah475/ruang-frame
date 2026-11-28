import { Component } from 'react'

// Kalau ada error tak terduga, tampilkan layar ramah alih-alih halaman putih kosong
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('[Ruang Frame] Error:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="grid min-h-dvh place-items-center bg-cream px-6 text-center">
        <div>
          <p className="text-5xl">🫣</p>
          <h1 className="mt-4 font-serif text-3xl">Ups, ada yang error</h1>
          <p className="mt-2 text-cocoa/70">Tenang, coba muat ulang halamannya.</p>
          <button onClick={() => window.location.assign('/')} className="btn-primary mt-8">
            Kembali ke awal
          </button>
        </div>
      </div>
    )
  }
}
