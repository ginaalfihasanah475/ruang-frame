import { create } from 'zustand'

// Menyimpan data satu sesi foto (dari Studio -> Editor -> Result).
// Foto disimpan di memori browser saja, tidak dikirim ke server sampai user minta QR.
export const useSessionStore = create((set) => ({
  shotCount: 4, // 3, 4, atau 6
  timer: 3, // 3, 5, atau 10 detik
  mirror: true,
  photos: [], // array dataURL
  frame: null, // object frame yang dipilih
  mood: null,

  setShotCount: (shotCount) => set({ shotCount }),
  setTimer: (timer) => set({ timer }),
  setMirror: (mirror) => set({ mirror }),
  setFrame: (frame) => set({ frame }),
  setMood: (mood) => set({ mood }),
  addPhoto: (photo) => set((s) => ({ photos: [...s.photos, photo] })),
  replacePhoto: (index, photo) =>
    set((s) => ({ photos: s.photos.map((p, i) => (i === index ? photo : p)) })),
  resetSession: () => set({ photos: [], frame: null, mood: null }),
}))
