# Ruang Frame 📸

Digital photobooth berbasis web: foto ala photobooth Korea langsung dari HP atau laptop.
Stack: **React (Vite) + Tailwind CSS v4 + Supabase**, dideploy ke **Vercel** lewat **GitHub**.

> Untuk mengganti nama aplikasi, ubah `APP_NAME` di `src/config.js`
> dan `<title>` di `index.html`.

---

## Langkah 1 — Setup (kerjakan berurutan)

### A. Persiapan di laptop
1. Install **Node.js versi LTS** dari https://nodejs.org, lalu cek di terminal: `node -v`
2. Ekstrak folder proyek ini, buka di VS Code, lalu jalankan di terminal:
   ```bash
   npm install
   npm run dev
   ```
3. Buka `http://localhost:5173`. Halaman Home sudah tampil dan di pojok kiri bawah
   ada label merah muda **"Supabase belum terhubung"**. Itu normal.

### B. Siapkan Supabase
1. Daftar di https://supabase.com, lalu **New project** (region: **Singapore**, supaya cepat dari Indonesia).
   Simpan password database-nya.
2. Buka **SQL Editor → New query**, paste seluruh isi `supabase/schema.sql`, lalu klik **Run**.
   Kalau berhasil akan muncul "Success. No rows returned".
3. Buka **Project Settings → API** (atau **API Keys**), lalu salin:
   - **Project URL**
   - **anon / publishable key** (JANGAN pakai `service_role` / secret key)
4. Di folder proyek, salin `.env.example` menjadi `.env.local`, lalu isi:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...  (atau sb_publishable_...)
   ```
5. Matikan `npm run dev` (Ctrl+C), jalankan lagi, lalu refresh browser.
   Label di pojok kiri bawah sekarang harus hijau: **"Supabase terhubung ✓ — 0 frame di database"**.

### C. Upload ke GitHub
```bash
git init
git add .
git commit -m "Setup awal Ruang Frame"
git branch -M main
git remote add origin https://github.com/USERNAME/ruang-frame.git
git push -u origin main
```
(Buat repo kosong dulu di github.com dengan nama `ruang-frame`.)
File `.env.local` otomatis **tidak ikut ter-upload** karena sudah ada di `.gitignore`.

### D. Deploy ke Vercel
1. Login https://vercel.com memakai akun GitHub, klik **Add New → Project**, lalu pilih repo `ruang-frame`.
2. Framework akan terdeteksi sebagai **Vite**. Buka bagian **Environment Variables**, lalu
   tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (isi sama dengan `.env.local`).
3. Klik **Deploy**. Kamu akan mendapat link seperti `https://ruang-frame.vercel.app`.
4. Kembali ke Supabase, buka **Authentication → URL Configuration**, lalu isi **Site URL** dengan link Vercel tadi
   (dibutuhkan nanti untuk login).
5. Uji: buka link Vercel di HP, lalu coba buka `/frames` dan refresh. Halaman tidak boleh error 404
   (sudah ditangani oleh `vercel.json`).

Mulai sekarang, setiap `git push` ke `main` akan **otomatis dideploy ulang** oleh Vercel.

---

## Struktur folder
```
src/
├─ pages/         Halaman (Home, Studio, Gallery, Editor, Result, Share, ...)
├─ components/    Komponen UI yang dipakai ulang
├─ features/      Logika per fitur (camera, editor, frames) — mulai Langkah 2
├─ lib/           Koneksi Supabase
├─ store/         State sesi foto (zustand)
└─ config.js      Nama aplikasi & pengaturan umum
supabase/
└─ schema.sql     Tabel, RLS, fungsi QR, dan storage bucket
```

## Roadmap
- [x] 1. Setup proyek, database, deploy
- [ ] 2. Kamera, countdown, ambil 3/4/6 foto, retake
- [ ] 3. Frame gallery + gabung foto di Canvas + unduh PNG/JPG
- [ ] 4. Editor: filter, teks, tanggal, stiker
- [ ] 5. QR Code (upload ke Storage + halaman `/s/:token`)
- [ ] 6. Login opsional, My Creations, Custom Frame, Mood of the Day, Random Frame
- [ ] 7. Polish & uji di Android/iPhone

## Catatan penting
- Proyek Supabase gratis akan **di-pause jika 1 minggu tidak dipakai**. Buka dashboard beberapa hari sebelum pameran.
- Kamera hanya bisa diakses lewat **HTTPS** atau `localhost`. Untuk tes kamera di HP, pakai link Vercel.
