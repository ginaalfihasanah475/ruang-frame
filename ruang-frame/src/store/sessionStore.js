import { create } from 'zustand'
import { DEFAULT_EDITS } from '../features/editor/composeFrame.js'

// Menyimpan data satu sesi foto (Studio -> Frames -> Editor -> Result).
// Foto disimpan di memori browser saja, tidak dikirim ke server sampai user minta QR.
export const useSessionStore = create((set) => ({
  shotCount: 4, // 3, 4, atau 6
  timer: 3, // 3, 5, atau 10 detik
  mirror: true,
  sound: true,
  photos: [], // array dataURL (JPEG)
  frame: null, // { themeId, layoutId }
  mood: null,
  edits: DEFAULT_EDITS, // filter, tulisan, stiker

  setShotCount: (shotCount) => set({ shotCount }),
  setTimer: (timer) => set({ timer }),
  setMirror: (mirror) => set({ mirror }),
  setSound: (sound) => set({ sound }),
  setFrame: (frame) => set({ frame }),
  setMood: (mood) => set({ mood }),
  addPhoto: (photo) => set((s) => ({ photos: [...s.photos, photo] })),
  replacePhoto: (index, photo) =>
    set((s) => ({ photos: s.photos.map((p, i) => (i === index ? photo : p)) })),
  resetPhotos: () => set({ photos: [] }),
  setPhotos: (photos) => set({ photos }),

  setEdits: (patch) => set((s) => ({ edits: { ...s.edits, ...patch } })),
  updateSticker: (id, patch) =>
    set((s) => ({
      edits: { ...s.edits, stickers: s.edits.stickers.map((st) => (st.id === id ? { ...st, ...patch } : st)) },
    })),
  removeSticker: (id) =>
    set((s) => ({ edits: { ...s.edits, stickers: s.edits.stickers.filter((st) => st.id !== id) } })),
  resetEdits: () => set({ edits: DEFAULT_EDITS }),

  resetSession: () => set({ photos: [], frame: null, mood: null, edits: DEFAULT_EDITS }),
}))
