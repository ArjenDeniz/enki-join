<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { audienceBlob, HALL, WANDERER } from '../hall/createHall.js'
import { landings, leavesSplat, wanderer } from '../hall/wander.js'
import { drawSplat, drawWanderer, gathering, GROUNDED, hopping, resting } from '../hall/wandererSprite.js'
import { reducedMotion } from '../motion.js'

const TICK = 50, HOP = 500 // milliseconds
const HURRY = 1.6 // how much faster it goes home
const WAIT = 2.5, GATHER = 0.8 // hops it stays seated after the lights go up, the last part of it ducking

// hall and button: the elements it travels between.
const props = defineProps({
  film: { type: Object, required: true },
  hall: { type: Object, default: null },
  button: { type: Object, default: null },
})

const canvas = ref(null)
const blob = audienceBlob(WANDERER)
// at: how many hops from its seat, 2.5 is halfway to the third landing. rested: how long it has been at either end, in hops.
// It begins well rested, in its seat.
let at = 0, rested = 1, leaving = false, timer, resizer

function pose(spots) {
  const end = spots.length - 1
  if (at === end && leaving) return resting(spots[end], rested)
  if (at === 0) {
    if (!leaving) return rested < 1 ? resting(spots[0], rested) : null
    return rested < WAIT - GATHER ? null : gathering(spots[0], (rested - WAIT + GATHER) / GATHER)
  }
  const from = leaving ? Math.floor(at) : Math.ceil(at), to = leaving ? from + 1 : from - 1
  return hopping(spots[from], spots[to], Math.abs(at - from), Math.min(from, to) === 0 || Math.max(from, to) === end)
}

// Measured on every step, so a resized window never leaves it in the wrong place.
function draw(hops = 0) {
  const { hall, button, film } = props
  if (film.held.game || !hall?.isConnected || !button?.isConnected) return
  const page = canvas.value.parentElement.getBoundingClientRect()
  const room = hall.getBoundingClientRect(), goal = button.getBoundingClientRect()
  const k = room.width / HALL.w
  const x = (px) => (px - room.left) / k, y = (px) => (px - room.top) / k
  const right = Math.floor(x(page.right)), top = y(page.top)
  const target = { left: x(goal.left), right: x(goal.right), top: y(goal.top), bottom: y(goal.bottom) }
  const spots = landings(target, { right, top })
  const end = spots.length - 1

  const resting = leaving ? at >= end || (at === 0 && rested < WAIT) : at === 0
  if (resting) rested += hops
  else { at += leaving ? hops : -hops * HURRY; rested = 0 }
  at = Math.max(0, Math.min(at, end))
  wanderer.value = pose(spots)

  // The canvas reaches from the hall to the right end of the page and up to its top, on the same pixel grid as the hall.
  const above = Math.ceil(-top), height = above + HALL.h
  const el = canvas.value
  if (el.width !== right) el.width = right
  if (el.height !== height) el.height = height
  Object.assign(el.style, { left: `${room.left - page.left}px`, top: `${room.top - page.top - above * k}px`, width: `${right * k}px`, height: `${height * k}px` })
  const ctx = el.getContext('2d')
  ctx.setTransform(1, 0, 0, 1, 0, above)
  ctx.clearRect(0, -above, right, height)
  if (!wanderer.value) return
  // On the way home it picks its splats up again.
  spots.forEach((spot, n) => { if (n && n <= at && n < end && leavesSplat(spot, target)) drawSplat(ctx, spot, n, leaving ? at - n : 1) })
  drawWanderer(ctx, blob, wanderer.value)
  ctx.clearRect(0, 0, HALL.w, HALL.h) // the hall draws this part, behind its seats
}

function step() {
  draw(TICK / HOP)
  if (!leaving && at === 0 && !wanderer.value) stop()
}
function stop() { clearInterval(timer); timer = null }

function go(out) {
  if (out === leaving) return
  // Turning around in the air keeps it at the same spot, a hop only counts its time on the ground in the other direction.
  const part = leaving ? at % 1 : Math.ceil(at) - at
  if (part > GROUNDED) at += leaving ? -GROUNDED : GROUNDED
  else at = leaving ? Math.floor(at) : Math.ceil(at)
  // Called back before it got up, it just stays.
  rested = !out && at === 0 && !wanderer.value ? 1 : 0
  leaving = out
  if (reducedMotion) { at = out ? Infinity : 0; rested = Infinity; draw() } else timer ??= setInterval(step, TICK)
}

watch(() => props.film.ended, go)
// Whoever comes back from the game finds it on its way home.
watch(() => props.film.held.game, (playing) => { if (!playing) go(false) }, { flush: 'post' })

onMounted(() => {
  resizer = new ResizeObserver(() => draw())
  resizer.observe(canvas.value.parentElement)
})
onUnmounted(() => { stop(); resizer.disconnect(); wanderer.value = null })
</script>

<template>
  <canvas v-show="!film.held.game" ref="canvas" class="wanderer" width="1" height="1" aria-hidden="true" />
</template>

<style scoped>
.wanderer { image-rendering: pixelated; pointer-events: none; position: absolute; }
</style>
