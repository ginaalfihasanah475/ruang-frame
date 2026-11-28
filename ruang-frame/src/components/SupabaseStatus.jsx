import { useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase.js'

// Hanya tampil saat development untuk mengecek koneksi ke Supabase
export default function SupabaseStatus() {
  const [status, setStatus] = useState('checking')
  const [detail, setDetail] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setStatus('error')
      setDetail('.env.local belum diisi')
      return
    }
    supabase
      .from('frames')
      .select('id', { count: 'exact', head: true })
      .then(({ count, error }) => {
        if (error) {
          setStatus('error')
          setDetail(error.message)
        } else {
          setStatus('ok')
          setDetail(`${count ?? 0} frame di database`)
        }
      })
  }, [])

  const color = { checking: 'bg-beige', ok: 'bg-sage', error: 'bg-blush' }[status]
  const label = { checking: 'Mengecek Supabase…', ok: 'Supabase terhubung ✓', error: 'Supabase belum terhubung' }[status]

  return (
    <div className={`fixed bottom-4 left-4 z-50 rounded-2xl px-4 py-2 text-xs shadow ${color}`}>
      <strong>{label}</strong>
      {detail && <span className="block opacity-70">{detail}</span>}
    </div>
  )
}
