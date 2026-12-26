// Short sound effects, made with ElevenLabs.
import clap from './assets/sounds/clap.mp3'
import projector from './assets/sounds/projector.mp3'
import shush from './assets/sounds/shush.mp3'
import wave from './assets/sounds/wave.mp3'

const load = (url) => Object.assign(new Audio(url), { preload: 'auto' })
const sounds = { clap: load(clap), projector: load(projector), shush: load(shush), wave: load(wave) }

export function playSound(name) {
  if (document.hidden) return
  sounds[name].currentTime = 0
  // Browsers refuse sound before the visitor's first click. Then the page just stays silent.
  sounds[name].play().catch(() => {})
}
