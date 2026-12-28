<script setup>
import { computed, onMounted, reactive, ref, watchEffect } from 'vue'
import { DARK, LIGHT, randomGuest } from '../hall/blobs.js'
import { PALETTES } from '../hall/palette.js'
import { labels } from '../invitation.js'
import { MAX_LINE, takeSeat } from '../seats.js'
import { log } from '../trail.js'
import PixelIcon from './PixelIcon.vue'

const emit = defineEmits(['close'])

const SIZE = 16, ERASER = 0
const MOVES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

const dialog = ref(null)
const canvas = ref(null)
const blob = ref(randomGuest())
const palette = ref('Enki')
const colour = ref(1)
const line = ref('')
const state = ref('')
const cursor = reactive({ x: 7, y: 7 })
const colours = computed(() => PALETTES[palette.value])
const empty = computed(() => blob.value.every((v) => v === ERASER))

onMounted(() => {
  log('seat open')
  dialog.value.showModal()
  watchEffect(() => {
    const ctx = canvas.value.getContext('2d')
    ctx.clearRect(0, 0, SIZE, SIZE)
    blob.value.forEach((v, i) => {
      if (!v) return
      ctx.fillStyle = colours.value[v]
      ctx.fillRect(i % SIZE, Math.floor(i / SIZE), 1, 1)
    })
  })
})

const paint = (x, y) => { blob.value[y * SIZE + x] = colour.value }

// A fast finger skips squares, so each move paints the line from the last one.
let last = null
function squareAt(e) {
  const box = canvas.value.getBoundingClientRect()
  const at = (p, start, length) => Math.max(0, Math.min(SIZE - 1, Math.floor(((p - start) / length) * SIZE)))
  return { x: at(e.clientX, box.left, box.width), y: at(e.clientY, box.top, box.height) }
}
function onDown(e) {
  if (e.button) return
  canvas.value.setPointerCapture(e.pointerId)
  last = squareAt(e)
  paint(last.x, last.y)
}
function onMove(e) {
  if (!last) return
  const to = squareAt(e)
  const steps = Math.max(Math.abs(to.x - last.x), Math.abs(to.y - last.y))
  for (let i = 1; i <= steps; i++) {
    paint(Math.round(last.x + ((to.x - last.x) * i) / steps), Math.round(last.y + ((to.y - last.y) * i) / steps))
  }
  last = to
}
function onKey(e) {
  const move = MOVES[e.key]
  if (move) {
    cursor.x = Math.max(0, Math.min(SIZE - 1, cursor.x + move[0]))
    cursor.y = Math.max(0, Math.min(SIZE - 1, cursor.y + move[1]))
  } else if (e.key === ' ') paint(cursor.x, cursor.y)
  else return
  e.preventDefault()
}

async function sit() {
  if (state.value === 'sending' || empty.value) return
  state.value = 'sending'
  try {
    await takeSeat([...blob.value], palette.value, line.value.trim())
    state.value = 'seated'
    dialog.value?.close()
  } catch (error) {
    console.error(error)
    state.value = 'failed'
  }
}

function closed() {
  if (state.value !== 'seated') log('seat closed')
  emit('close')
}
</script>

<template>
  <dialog ref="dialog" :aria-label="labels['seat button']" @close="closed">
    <form @submit.prevent="sit">
      <div class="row top">
        <button
          v-for="(c, name) in PALETTES" :key="name" type="button" class="palette" :aria-label="`${labels.palette} ${name}`" :aria-pressed="palette === name"
          :style="{ background: `conic-gradient(${c[2]} 25%, ${c[4]} 0 50%, ${c[3]} 0 75%, ${c[1]} 0)` }" @click="palette = name"
        />
        <button type="button" class="close" :aria-label="labels['seat close']" @click="dialog.close()"><PixelIcon name="close" /></button>
      </div>
      <div class="drawing">
        <canvas
          ref="canvas" :width="SIZE" :height="SIZE" tabindex="0" role="application" :aria-label="labels['seat grid']"
          @pointerdown="onDown" @pointermove="onMove" @pointerup="last = null" @pointercancel="last = null" @keydown="onKey"
        />
        <span class="cursor" :style="{ left: `${(cursor.x / SIZE) * 100}%`, top: `${(cursor.y / SIZE) * 100}%` }" />
      </div>
      <div class="tools">
        <div class="row">
          <button
            v-for="n in [1, 2, 3, 4, DARK, LIGHT]" :key="n" type="button" class="colour" :aria-label="`${labels.colour} ${n}`" :aria-pressed="colour === n"
            :style="{ background: colours[n] }" @click="colour = n"
          />
          <button type="button" class="colour" :aria-label="labels.eraser" :aria-pressed="colour === ERASER" @click="colour = ERASER"><PixelIcon name="eraser" /></button>
        </div>
        <div class="row">
          <input v-model="line" type="text" :maxlength="MAX_LINE" autocomplete="off" :aria-label="labels['seat line']" :placeholder="labels['seat line']">
          <button class="main" :aria-disabled="state === 'sending' || empty">{{ labels['seat button'] }}</button>
        </div>
        <p role="status">{{ state === 'failed' ? labels['seat failed'] : labels['seat note'] }}</p>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
dialog {
  background: var(--navy);
  border: 0;
  border-radius: var(--radius-md);
  box-shadow: var(--shadow);
  color: var(--off);
  max-height: calc(100dvh - 16px);
  max-width: none;
  overflow: auto;
  padding: 12px;
  width: min(100% - 16px, 364px);
  animation: arrive 0.3s ease-out;
}
dialog::backdrop { animation: appear 0.3s ease-out; background: color-mix(in srgb, var(--char) 60%, transparent); }
form { display: grid; gap: 12px; grid-template-columns: minmax(0, 1fr); }

.drawing { position: relative; }
canvas {
  aspect-ratio: 1;
  background: repeating-conic-gradient(var(--off) 0 25%, color-mix(in srgb, var(--off) 80%, var(--aqua)) 0 50%) 0 0 / 12.5% 12.5%;
  border-radius: 12px;
  cursor: crosshair;
  display: block;
  image-rendering: pixelated;
  touch-action: none;
  width: 100%;
}
.cursor { box-shadow: 0 0 0 2px var(--navy), 0 0 0 4px var(--sun); display: none; height: 6.25%; pointer-events: none; position: absolute; width: 6.25%; }
canvas:focus-visible + .cursor { display: block; }

.close { background: none; height: 40px; margin-left: auto; min-height: 0; padding: 0; width: 40px; }
.close svg { height: 14px; width: 14px; }

.tools { display: grid; gap: 12px; }
.row { align-items: center; display: flex; gap: 6px; justify-content: space-between; }
.top { gap: 12px; justify-content: flex-start; }
.palette, .colour { border: 2px solid var(--button-line); flex: none; min-height: 0; padding: 0; transition: transform var(--spring); }
.palette { height: 40px; width: 40px; }
.colour { height: 34px; width: 34px; }
.colour svg { height: 16px; width: 16px; }
[aria-pressed="true"] { border-color: var(--navy); box-shadow: 0 0 0 2px var(--sun); }

input {
  background: var(--button);
  border: 1px solid var(--button-line);
  border-radius: var(--radius-pill);
  color: var(--off);
  flex: 1;
  font: 16px/1.5 var(--text);
  height: 36px;
  min-width: 0;
  padding: 0 14px;
}
input::placeholder { color: var(--off); opacity: 0.75; }
.main { background: var(--sun); color: var(--char); flex: none; min-height: 36px; }
[aria-disabled="true"] { opacity: 0.5; }
p { font-size: 13px; line-height: 1.35; text-align: center; }

/* A phone held sideways has room beside the drawing, not below it. */
@media (max-height: 500px) and (min-width: 560px) {
  dialog { width: min(100% - 16px, 680px); }
  form { column-gap: 16px; grid-template-columns: min(300px, 100dvh - 40px) minmax(0, 1fr); grid-template-rows: auto 1fr; }
  .drawing { grid-row: 1 / 3; }
  .top { grid-column: 2; }
  .tools { align-content: start; }
}
</style>
