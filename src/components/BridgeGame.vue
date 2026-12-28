<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { createBridge, plankAt } from '../bridge/createBridge.js'
import { bridge, IDEAS, MAX_LENGTH, sendIdeas, startOver } from '../ideas.js'
import { labels } from '../invitation.js'
import { reducedMotion } from '../motion.js'
import PixelIcon from './PixelIcon.vue'

const emit = defineEmits(['close'])

const OURS = [labels['first plank'], labels['second plank']]

const canvas = ref(null)
const root = ref(null)
const input = ref(null)
const draft = ref('')
const picked = ref(-1)
const built = ref(bridge.ideas.length === IDEAS)
const sending = ref(false)
const failed = ref(false)
let scene, demo

const planks = computed(() => [...OURS, ...bridge.ideas].map((text, i) => ({ text, ...plankAt(i) })))
const bubble = computed(() => planks.value[picked.value])

// Until the visitor does something, our two planks take turns showing their sentence.
function startDemo() {
  picked.value = 0
  if (!reducedMotion) demo = setInterval(() => { picked.value = 1 - picked.value }, 3400)
}
function pick(i) {
  clearInterval(demo)
  picked.value = picked.value === i ? -1 : i
}

function lay() {
  const text = draft.value.trim()
  if (!text) return input.value.focus()
  if (!scene.lay()) return
  clearInterval(demo)
  draft.value = ''
  bridge.ideas.push(text)
  picked.value = planks.value.length - 1
}

// The field goes away with the last plank, so the keyboard needs a new place to start from.
function finish() {
  built.value = true
  root.value.focus({ preventScroll: true })
}

async function send() {
  if (sending.value) return
  sending.value = true
  failed.value = false
  try { await sendIdeas() } catch (error) { console.error(error); failed.value = true }
  sending.value = false
}

function again() {
  startOver()
  built.value = false
  scene.reset(OURS.length)
  startDemo()
}

const onVisibility = () => scene.run(!document.hidden)
const onKey = (e) => { if (e.key === 'Escape') emit('close') }
onMounted(() => {
  scene = createBridge(canvas.value, { still: reducedMotion, laid: planks.value.length, onDone: finish })
  scene.run(true)
  if (!bridge.ideas.length) startDemo()
  document.addEventListener('visibilitychange', onVisibility)
  addEventListener('keydown', onKey)
  root.value.focus({ preventScroll: true })
})
onUnmounted(() => {
  clearInterval(demo)
  document.removeEventListener('visibilitychange', onVisibility)
  removeEventListener('keydown', onKey)
  scene.destroy()
})
</script>

<template>
  <section ref="root" class="game" tabindex="-1" :aria-label="labels['game button']">
    <p class="turn"><PixelIcon name="turn" />{{ labels['turn phone'] }}</p>
    <div class="board">
      <div class="stage">
        <canvas ref="canvas" width="320" height="200" role="img" :aria-label="labels['bridge description']" />
        <span class="sign event" aria-hidden="true">{{ labels['event sign'] }}</span>
        <span class="sign audience" aria-hidden="true">{{ labels['audience sign'] }}</span>
        <button
          v-for="(p, i) in planks" :key="i" type="button" class="plank"
          :style="{ left: `${p.x}%`, top: `${p.y}%` }" :aria-label="`${labels.plank} ${i + 1}: ${p.text}`" @click="pick(i)"
        />
        <p v-if="bubble" :key="picked" class="bubble" :style="{ left: `${Math.min(76, Math.max(24, bubble.x))}%`, top: `${bubble.y}%` }">{{ bubble.text }}</p>
        <button type="button" class="close" :aria-label="labels['game close']" @click="emit('close')"><PixelIcon name="close" /></button>
      </div>

      <form v-if="!built" class="card" @submit.prevent="lay">
        <label for="idea">{{ labels['game question'] }}</label>
        <div class="row">
          <input id="idea" ref="input" v-model="draft" type="text" :maxlength="MAX_LENGTH" autocomplete="off" enterkeyhint="done" :placeholder="labels['idea placeholder']">
          <span class="laid">{{ bridge.ideas.length }} / {{ IDEAS }}</span>
          <button class="main">{{ labels['lay idea'] }}</button>
        </div>
      </form>
      <div v-else class="card finish">
        <div role="status">
          <p class="news">{{ bridge.sent ? labels['ideas sent'] : failed ? labels['ideas failed'] : labels['bridge built'] }}</p>
          <p v-if="!bridge.sent" class="note">{{ labels['ideas note'] }}</p>
        </div>
        <button v-if="bridge.sent" type="button" @click="again">{{ labels['build again'] }}</button>
        <button v-else type="button" class="main" :aria-disabled="sending" @click="send">{{ sending ? labels['sending ideas'] : labels['send ideas'] }}</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.game { outline: none; }
.board { position: relative; }
.stage { aspect-ratio: 320 / 200; border-radius: 12px; container-type: inline-size; overflow: hidden; position: relative; }
canvas { display: block; height: 100%; image-rendering: pixelated; width: 100%; }

.sign {
  align-content: center;
  color: var(--off);
  font: 500 2.4cqw/1 var(--pixel);
  height: 5%;
  pointer-events: none;
  position: absolute;
  text-align: center;
}
.event { left: 9.375%; letter-spacing: 0.08em; top: 66.5%; width: 11.25%; }
.audience { left: 81.5%; letter-spacing: 0.04em; top: 43.5%; width: 15.7%; }

.plank {
  background: none;
  border: 0;
  border-radius: 6px;
  height: 12%;
  min-height: 24px;
  padding: 0;
  position: absolute;
  transform: translate(-50%, -50%) !important;
  width: 7.6%;
}
.plank:focus-visible { outline-color: var(--magenta); }

.bubble {
  background: var(--off);
  box-shadow: 0 -3px 0 var(--navy), 0 3px 0 var(--navy), -3px 0 0 var(--navy), 3px 0 0 var(--navy);
  color: var(--navy);
  font: 500 clamp(12px, 2cqw, 20px)/1.25 var(--pixel);
  max-width: 46%;
  overflow-wrap: break-word;
  padding: 6px 9px;
  pointer-events: none;
  position: absolute;
  transform: translate(-50%, calc(-100% - 6.5cqw));
  width: max-content;
  z-index: 1;
  animation: pop 0.28s ease-out;
  transform-origin: 0 0; /* the plank: the bubble grows out of it */
}

.close {
  background: color-mix(in srgb, var(--navy) 88%, transparent);
  height: 34px;
  min-height: 34px;
  padding: 0;
  position: absolute;
  right: clamp(6px, 1.6cqw, 14px);
  top: clamp(6px, 2.4cqw, 18px);
  width: 34px;
  z-index: 2;
}
.close svg { height: 16px; width: 16px; }

.card {
  background: color-mix(in srgb, var(--navy) 92%, transparent);
  border: 1px solid var(--button-line);
  border-radius: var(--radius-md);
  bottom: 14px;
  left: 50%;
  padding: 10px 10px 8px;
  position: absolute;
  transform: translateX(-50%);
  width: min(100% - 28px, 600px);
}
label { color: var(--sun); display: block; font: 700 15px/1.3 var(--text); margin: 0 8px 6px; }
.row { align-items: center; display: flex; gap: 8px; }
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
.laid { color: var(--sun); font: 700 14px/1 var(--text); font-variant-numeric: tabular-nums; white-space: nowrap; }
.card button { flex: none; min-height: 36px; }
.main { background: var(--sun); color: var(--char); }
.finish { align-items: center; display: flex; gap: 10px; justify-content: space-between; padding: 10px 12px 10px 18px; }
.news { font: 700 18px/1.25 var(--pixel); }
.note { font-size: 13px; line-height: 1.35; margin-top: 2px; }

.turn { display: none; }

/* On a phone the game takes the whole window. Held sideways, that makes the bridge as big as it gets. */
@media (max-width: 639px), (max-height: 500px) {
  .game { background: var(--navy); display: grid; inset: 0; overflow: auto; padding: 8px; place-content: center; grid-template-columns: minmax(0, 1fr); position: fixed; z-index: 3; }
  .board { justify-self: center; width: min(100%, (100dvh - 16px) * 1.6); }
}
@media (max-height: 500px) {
  .card { bottom: 4px; padding-block: 6px 5px; }
  label { margin-bottom: 4px; }
}
/* Held upright, there is no room on the picture, so the form moves below it. */
@media (max-width: 639px) and (orientation: portrait) {
  .card { margin-top: 10px; position: static; transform: none; width: 100%; }
  .finish { align-items: stretch; flex-direction: column; padding: 14px; }
}
@media (max-width: 639px) and (orientation: portrait) and (pointer: coarse) {
  .turn { align-items: center; color: var(--sun); display: flex; font: 500 15px/1.3 var(--pixel); gap: 10px; justify-content: center; margin-bottom: 14px; }
  .turn svg { height: 18px; width: 42px; }
}
</style>
