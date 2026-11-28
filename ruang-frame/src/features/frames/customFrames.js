// =====================================================================
//  FRAME PNG BUATAN SENDIRI
//
//  Cara menambah frame:
//  1. Desain frame di Canva/Figma, bagian untuk foto dibuat TRANSPARAN (bolong).
//  2. Export sebagai PNG (centang "transparent background" di Canva).
//  3. Simpan file PNG ke folder:  public/frames/
//  4. Tambahkan satu baris di daftar di bawah ini.
//
//  Posisi foto TIDAK perlu diatur manual — aplikasi otomatis mendeteksi
//  bagian yang transparan, lalu foto ditaruh di sana (urut dari atas-kiri).
//  Jumlah lubang = jumlah foto. Frame 4 lubang hanya muncul untuk sesi 4 foto.
//
//  category: 'cute' | 'street' | 'minimal' | 'luxury' | 'editorial' | 'seasonal'
//  moods   : opsional, pilih dari 'soft-girl', 'main-character', 'old-money',
//            'romantic', 'vintage-soul', 'dark-academia'
// =====================================================================

export const CUSTOM_FRAMES = [
  {
    id: 'contoh-strip-4',
    name: 'Contoh Frame PNG',
    category: 'cute',
    moods: ['soft-girl'],
    src: '/frames/contoh-strip-4.png',
  },

  // Contoh menambah frame baru:
  // {
  //   id: 'pink-ribbon',               // unik, huruf kecil, tanpa spasi
  //   name: 'Pink Ribbon',             // nama yang tampil di aplikasi
  //   category: 'cute',
  //   moods: ['soft-girl', 'romantic'],
  //   src: '/frames/pink-ribbon.png',  // nama file di public/frames/
  // },
]
