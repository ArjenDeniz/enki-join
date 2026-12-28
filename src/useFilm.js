// Plays the chapters: a title card, then one sentence at a time, then the closing line.
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { chapters } from './invitation.js'
import { reducedMotion } from './motion.js'
import { log } from './trail.js'

const TITLE = -1
const TICK = 250

export function useFilm() {
  const chapter = ref(0)
  const step = ref(TITLE)
  const playing = ref(!reducedMotion)
  const held = reactive({ reading: false, countdown: false, game: false, seat: false })
  let elapsed = 0, holdUntil = 0, timer

  const last = chapters.length - 1
  const sentences = computed(() => chapters[chapter.value].sentences)
  const ended = computed(() => step.value === sentences.value.length)

  function setStep(n) { step.value = n; elapsed = 0 }
  function open(n) { chapter.value = n; setStep(TITLE) }

  function advance() {
    if (held.countdown || ended.value) return
    if (step.value < sentences.value.length - 1) setStep(step.value + 1)
    else if (chapter.value < last) open(chapter.value + 1)
    else { setStep(sentences.value.length); playing.value = false; log('end') }
  }
  function goTo(n) {
    if (n < 0 || n > last) return
    log('chapter', n + 1)
    holdUntil = Date.now() + 6000
    open(n)
  }
  function toggle() {
    log(ended.value ? 'again' : playing.value ? 'pause' : 'play')
    if (ended.value) open(0)
    playing.value = !playing.value
    holdUntil = 0
  }

  // Long sentences stay longer.
  const duration = () => step.value === TITLE ? 2600 : Math.min(9000, Math.max(3200, sentences.value[step.value].length * 65))

  function tick() {
    if (!playing.value || held.reading || held.countdown || held.game || held.seat || document.hidden || Date.now() < holdUntil) return
    elapsed += TICK
    if (elapsed >= duration()) advance()
  }
  function onKey(e) {
    if (held.game || held.seat || e.target.closest?.('input, textarea') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    if (e.key === 'ArrowRight') goTo(chapter.value + 1)
    if (e.key === 'ArrowLeft') goTo(chapter.value - 1)
  }
  onMounted(() => { timer = setInterval(tick, TICK); addEventListener('keydown', onKey) })
  onUnmounted(() => { clearInterval(timer); removeEventListener('keydown', onKey) })

  return reactive({ chapter, step, playing, ended, sentences, last, held, advance, goTo, toggle })
}
