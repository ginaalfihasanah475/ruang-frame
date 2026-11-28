// Efek suara dibuat langsung dengan Web Audio API, jadi tidak perlu file mp3.
let audioCtx = null

function getCtx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    audioCtx = new AC()
  }
  if (audioCtx.state === 'suspended') audioCtx.resume()
  return audioCtx
}

/** Bunyi "tit" saat hitung mundur */
export function beep(freq = 880, duration = 0.09, volume = 0.15) {
  const ac = getCtx()
  if (!ac) return
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = 'sine'
  osc.frequency.value = freq
  gain.gain.setValueAtTime(volume, ac.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration)
  osc.connect(gain).connect(ac.destination)
  osc.start()
  osc.stop(ac.currentTime + duration)
}

/** Bunyi "cekrek" shutter kamera */
export function shutter() {
  const ac = getCtx()
  if (!ac) return
  const length = Math.floor(ac.sampleRate * 0.12)
  const buffer = ac.createBuffer(1, length, ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3)
  }
  const src = ac.createBufferSource()
  const gain = ac.createGain()
  gain.gain.value = 0.35
  src.buffer = buffer
  src.connect(gain).connect(ac.destination)
  src.start()
}
