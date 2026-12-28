<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { AUDIENCE, createHall, seatAt, WANDERER } from '../hall/createHall.js'
import { makeGuest } from '../hall/blobs.js'
import { PALETTES } from '../hall/palette.js'
import { wanderer } from '../hall/wander.js'
import { audience, chapters, labels } from '../invitation.js'
import { reducedMotion } from '../motion.js'
import { visitors } from '../seats.js'
import { playSound } from '../sounds.js'
import { log } from '../trail.js'
import PixelIcon from './PixelIcon.vue'
import ReactionButtons from './ReactionButtons.vue'

const COUNT_FROM = 3

const props = defineProps({ film: { type: Object, required: true } })

const canvas = ref(null)
const root = ref(null)
const count = ref(0)
const bubble = ref(null)
let hall, countTimer, bubbleTimer, helloTimer, resizer

const screen = computed(() => {
  const { film } = props
  const title = chapters[film.chapter].title
  if (count.value) return { key: `count ${count.value}`, kind: 'big', text: count.value }
  if (film.ended) return { key: 'end', kind: 'big', text: labels['closing line'] }
  if (film.step < 0) return { key: `${film.chapter} title`, kind: 'title', text: title }
  return { key: `${film.chapter} ${film.step}`, kind: 'sentence', text: film.sentences[film.step], title }
})

// Shrinks long text until it fits the screen.
function fitText(el) {
  el.style.fontSize = ''
  let size = parseFloat(getComputedStyle(el).fontSize)
  while (size > 8 && (el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth)) el.style.fontSize = `${size -= 1}px`
}
const fitScreen = () => root.value.querySelectorAll('.words').forEach(fitText)

function sitting(seat, line) {
  const { x, y, row } = seatAt(seat)
  return { seat, row, line, x: ((x + 8) / 320) * 100, y: ((y + 6) / 200) * 100 }
}
const away = computed(() => wanderer.value !== null)
const blobs = computed(() => [
  ...AUDIENCE.map((seat, i) => sitting(seat, audience[i % audience.length])).filter((b) => b.seat !== WANDERER || !away.value),
  ...visitors.guests.map((g) => sitting(g.seat, g.line || labels['quiet blob'])),
])

function say(next) {
  clearTimeout(bubbleTimer)
  bubble.value = next
  hall.talk(next?.seat ?? null)
  if (next) bubbleTimer = setTimeout(() => say(null), 3500)
}
function talk(b) {
  if (bubble.value?.seat === b.seat) return say(null)
  // Front rows speak downwards, so they don't cover the screen.
  say({ seat: b.seat, text: b.line, x: Math.min(74, Math.max(26, b.x)), y: b.y, below: b.row < 2 })
}
// The visitor's own blob talks by itself when it lands. Only a click is theirs.
function ask(b) { log('blob', b.seat + 1); talk(b) }
function sneakOut() {
  log('exit')
  hall.startle()
  playSound('shush')
  say({ text: labels.shush, x: 26, y: 31, below: true })
}

function clap() { log('clap'); hall.clap(); playSound('clap') }
function wave() { log('wave'); hall.wave(); playSound('wave') }
function skip() { log('screen'); props.film.advance() }

function startCountdown() {
  if (count.value) return
  props.film.held.countdown = true
  hall?.countdown(true)
  count.value = COUNT_FROM
  playSound('projector')
  countTimer = setInterval(() => {
    if (document.hidden || props.film.held.seat) return
    count.value--
    if (count.value) return
    clearInterval(countTimer)
    hall.countdown(false)
    props.film.held.countdown = false
  }, 1000)
}
// The film opens with a countdown. It starts before the hall is drawn, so the number is the first thing on the screen.
if (!reducedMotion) startCountdown()

function rewind() { log('projector'); startCountdown() }

// Playing it again from the end starts like the first time.
function playOrPause() {
  const again = props.film.ended
  props.film.toggle()
  if (again) startCountdown()
}

// While the film plays, the lights go down and everyone watches the screen.
function followFilm(playing) { hall.watch(playing); hall.dim(playing) }
watch(() => props.film.playing, followFilm)

function inviteGuests() {
  hall.invite(visitors.guests.map((g) => [g.seat, makeGuest(g.blob, PALETTES[g.palette])]))
}
watch(() => visitors.guests, inviteGuests)
// Whoever just sat down says hello, once it has landed.
watch(() => visitors.mine, (mine) => {
  say(null)
  helloTimer = setTimeout(() => talk(blobs.value.find((b) => b.seat === mine.seat)), hall.arrive(mine.seat))
}, { flush: 'post' })

watch(wanderer, (pose) => hall.wander(pose))
watch(away, () => { if (bubble.value?.seat === WANDERER) say(null) })

const onVisibility = () => hall.run(!document.hidden)
onMounted(() => {
  hall = createHall(canvas.value, { still: reducedMotion })
  inviteGuests()
  hall.wander(wanderer.value)
  hall.run(true)
  followFilm(props.film.playing)
  hall.countdown(count.value > 0)
  document.addEventListener('visibilitychange', onVisibility)
  resizer = new ResizeObserver(fitScreen)
  resizer.observe(root.value)
  document.fonts.ready.then(() => nextTick(fitScreen))
})
onUnmounted(() => {
  document.removeEventListener('visibilitychange', onVisibility)
  resizer.disconnect()
  clearInterval(countTimer)
  clearTimeout(bubbleTimer)
  clearTimeout(helloTimer)
  hall.destroy()
})
</script>

<template>
  <div ref="root" class="hall">
    <canvas ref="canvas" width="320" height="200" role="img" :aria-label="labels['hall description']" />

    <div class="screen" aria-hidden="true" @click="skip">
      <Transition name="fade" mode="out-in" @enter="fitScreen">
        <div :key="screen.key" class="slide">
          <span class="words" :class="[screen.kind, { wide: screen.title }]">{{ screen.text }}</span>
          <span v-if="screen.title" class="words title narrow">{{ screen.title }}</span>
        </div>
      </Transition>
    </div>
    <button v-if="!reducedMotion" type="button" class="bare play" :aria-label="film.playing ? labels.pause : labels.play" @click="playOrPause">
      <PixelIcon :name="film.playing ? 'pause' : 'play'" />
    </button>

    <button
      v-for="(b, i) in blobs" :key="b.seat" type="button" class="bare spot blob"
      :style="{ left: `${b.x}%`, top: `${b.y}%` }" :aria-label="`${labels.blob} ${i + 1}`" @click="ask(b)"
    />
    <button type="button" class="bare spot projector" :aria-label="labels.projector" @click="rewind" />
    <button type="button" class="bare spot exit" :aria-label="labels['exit lamp']" @click="sneakOut">{{ labels['exit sign'] }}</button>

    <div role="status">
      <p v-if="bubble" :key="`${bubble.seat} ${bubble.text}`" class="bubble" :class="{ below: bubble.below }" :style="{ left: `${bubble.x}%`, top: `${bubble.y}%` }">{{ bubble.text }}</p>
    </div>
    <ReactionButtons @clap="clap" @wave="wave" />
  </div>
</template>

<style scoped>
.hall { aspect-ratio: 320 / 200; border-radius: 12px; container-type: inline-size; overflow: hidden; position: relative; }
canvas { display: block; height: 100%; image-rendering: pixelated; width: 100%; }

.screen {
  color: var(--navy);
  cursor: pointer;
  height: 28%;
  left: 21.875%;
  overflow: hidden;
  position: absolute;
  top: 6%;
  width: 56.25%;
}
.slide { height: 100%; padding: 2% 11%; }
.words { align-content: center; display: block; height: 100%; overflow-wrap: break-word; text-align: center; }
.sentence { font: 500 clamp(9px, 2.8cqw, 28px)/1.25 var(--pixel); }
.title { font: 700 clamp(14px, 4.4cqw, 46px)/1.1 var(--pixel); }
.big { font: 700 clamp(22px, 8cqw, 84px)/1 var(--pixel); }
.narrow { display: none; }

/* On a phone a sentence is too small to read here, so the screen keeps the chapter title. */
@container (max-width: 560px) {
  .wide { display: none; }
  .narrow { display: block; }
}

.fade-enter-active, .fade-leave-active { transition: opacity var(--quick); }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.bare { background: none; border: 0; border-radius: 6px; min-height: 0; padding: 0; position: absolute; }

/* Sits in the upper right corner of the screen. */
.play { align-items: flex-start; color: var(--navy); height: 36px; justify-content: flex-end; padding: clamp(5px, 1cqw, 10px); right: 21.875%; top: 6%; width: 36px; }
.play svg { height: clamp(12px, 2.6cqw, 24px); width: clamp(12px, 2.6cqw, 24px); }
.play:focus-visible { outline-color: var(--magenta); outline-offset: -4px; }

.spot { min-height: 24px; min-width: 24px; transform: translate(-50%, -50%) !important; }
.blob { height: 9%; width: 5.6%; }
.projector { height: 10%; left: 50%; top: 93.5%; width: 6%; }
/* The hall draws the red sign, this puts the word on it. */
.exit { color: var(--off); font: 500 2.5cqw/1 var(--pixel); height: 6%; justify-content: center; left: 7.8125%; top: 26%; width: 8.125%; }

.bubble {
  background: var(--off);
  box-shadow: 0 -3px 0 var(--navy), 0 3px 0 var(--navy), -3px 0 0 var(--navy), 3px 0 0 var(--navy);
  color: var(--navy);
  font: 500 clamp(12px, 2.4cqw, 20px)/1.25 var(--pixel);
  max-width: 46%;
  padding: 6px 9px;
  pointer-events: none;
  position: absolute;
  transform: translate(-50%, calc(-100% - 5cqw));
  width: max-content;
  z-index: 1;
  animation: pop 0.28s ease-out;
  transform-origin: 0 0; /* the blob: the bubble grows out of it */
}
.bubble.below { transform: translate(-50%, 4cqw); }
</style>
