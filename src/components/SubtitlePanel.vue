<script setup>
import { chapters, labels } from '../invitation.js'
import { visitors } from '../seats.js'
import { log } from '../trail.js'
import SeatButton from './SeatButton.vue'

const props = defineProps({ film: { type: Object, required: true } })
defineEmits(['sit'])

// Which sentence of the chapter this is, counting across its paragraphs.
const place = (c, p, s) => c.paragraphs.slice(0, p).reduce((n, x) => n + x.length, s)
const isNow = (i, c, p, s) => props.film.chapter === i && props.film.step === place(c, p, s)

let start = null
function onDown(e) { start = e.pointerType === 'touch' ? { x: e.clientX, y: e.clientY } : null }
function onUp(e) {
  if (!start) return
  const dx = e.clientX - start.x, dy = e.clientY - start.y
  start = null
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) props.film.goTo(props.film.chapter + (dx < 0 ? 1 : -1))
}
function reading(e, on) { if (e.pointerType === 'mouse') props.film.held.reading = on }
</script>

<template>
  <section class="panel" @pointerdown="onDown" @pointerup="onUp" @pointercancel="start = null">
    <div class="chapters" @pointerenter="reading($event, true)" @pointerleave="reading($event, false)">
      <article v-for="(c, i) in chapters" :key="i" :class="{ shown: i === film.chapter }">
        <h2>{{ c.title }}</h2>
        <p v-for="(paragraph, p) in c.paragraphs" :key="p">
          <template v-for="(sentence, s) in paragraph" :key="s"><span :class="{ now: isNow(i, c, p, s) }">{{ sentence }}</span>{{ ' ' }}</template>
        </p>
      </article>
    </div>
    <div class="controls" :class="{ last: film.chapter === film.last }">
      <button type="button" class="arrow" :aria-label="labels.previous" :disabled="film.chapter === 0" @click="film.goTo(film.chapter - 1)">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" /></svg>
      </button>
      <span class="count">{{ film.chapter + 1 }} / {{ chapters.length }}</span>
      <button type="button" class="arrow next" :aria-label="labels.next" :disabled="film.chapter === film.last" @click="film.goTo(film.chapter + 1)">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
      </button>
      <SeatButton v-if="!visitors.seated" :brief="film.chapter === film.last" @click="$emit('sit')" />
      <a v-if="film.chapter === film.last" class="button write" href="#why-enki" @click="log('write')">{{ labels['write button'] }}</a>
    </div>
  </section>
</template>

<style scoped>
.panel { background: var(--panel); border-radius: var(--radius-sm); padding: 14px clamp(14px, 3vw, 22px) 10px; touch-action: pan-y; }

/* All chapters share one grid cell, so the panel keeps its height when they change. */
.chapters { display: grid; }
article { grid-area: 1 / 1; min-width: 0; overflow-wrap: break-word; visibility: hidden; }
article.shown { visibility: visible; }
h2 { color: var(--sun); font: 700 18px/1.3 var(--text); margin-bottom: 4px; }
p + p { margin-top: 6px; }
.now { text-decoration: underline 2px var(--sun); text-underline-offset: 4px; }

.controls { align-items: center; display: flex; margin: 6px 0 0 -8px; min-height: 36px; }
.arrow { background: none; padding: 0; width: 32px; }
.arrow:disabled { cursor: default; opacity: 0.3; transform: none; }
.arrow svg { fill: none; height: 16px; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 2; width: 16px; }
.count { font-size: 14px; font-variant-numeric: tabular-nums; }
.write { background: var(--sun); color: var(--char); white-space: nowrap; }
.next { margin-right: auto; }
.controls .button { margin-left: 8px; }

/* On a phone both buttons fit once the count makes room and the seat button drops its words. */
@media (max-width: 480px) {
  .controls .button { padding: 0 12px; }
  .last .count { display: none; }
}
@media (max-width: 340px) {
  .count { display: none; }
}
</style>
