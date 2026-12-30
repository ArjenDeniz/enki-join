<script setup>
import { computed, onMounted, ref, watchEffect } from 'vue'
import { makeGuest, randomGuest } from '../hall/blobs.js'
import { PALETTES } from '../hall/palette.js'
import { labels } from '../invitation.js'
import PixelIcon from './PixelIcon.vue'

// brief: beside another button, where a phone has no room for the words.
// plain: only the stroke of paint, where the visitor's own blob is already in sight.
const props = defineProps({ brief: Boolean, plain: Boolean })

// A blob waits to be painted, and the brush gives it the next palette on every dab.
const SIZE = 16
const looks = Object.values(PALETTES)
const blob = randomGuest()
const canvas = ref(null)
const dabs = ref(0)
const colours = computed(() => looks[dabs.value % looks.length])

onMounted(() => props.plain || watchEffect(() => {
  const ctx = canvas.value.getContext('2d')
  ctx.clearRect(0, 0, SIZE, SIZE)
  ctx.drawImage(makeGuest(blob, colours.value).front, 0, 0)
}))
</script>

<template>
  <button type="button" class="seat" :class="{ brief, plain }">
    <span v-if="!plain" class="art" aria-hidden="true">
      <canvas ref="canvas" :width="SIZE" :height="SIZE" />
      <span class="brush" @animationiteration="dabs++">
        <PixelIcon name="brush" />
        <PixelIcon name="bristles" :style="{ color: colours[1] }" />
      </span>
    </span>
    <span class="label">{{ labels['seat button'] }}</span>
  </button>
</template>

<style scoped>
.seat {
  --dab: 5s;
  background: none;
  border-radius: 8px;
  color: var(--navy);
  font: 700 17px/1 var(--pixel);
  gap: 6px;
  isolation: isolate;
  min-height: 36px;
  padding: 0 14px 0 8px;
  position: relative;
  white-space: nowrap;
}

/* The button is a stroke of paint, rough at both ends. */
.seat::before {
  content: "";
  inset: 0;
  position: absolute;
  z-index: -1;
  background: linear-gradient(var(--sun) 0 0) 0 / 0 100% no-repeat var(--aqua);
  clip-path: polygon(
    4px 0, calc(100% - 4px) 0, calc(100% - 4px) 4px, 100% 4px, 100% 14px, calc(100% - 6px) 14px, calc(100% - 6px) 20px,
    calc(100% - 2px) 20px, calc(100% - 2px) calc(100% - 4px), calc(100% - 6px) calc(100% - 4px), calc(100% - 6px) 100%,
    6px 100%, 6px calc(100% - 4px), 2px calc(100% - 4px), 2px 22px, 6px 22px, 6px 16px, 0 16px, 0 4px, 4px 4px
  );
  transition: background-size 0.35s steps(10);
}

.plain { padding: 0 16px; }

.art { align-self: flex-end; flex: none; height: 32px; position: relative; width: 42px; }
canvas {
  animation: painted var(--dab) -1.5s infinite;
  display: block;
  /* An outline, or a blob in the colour of the button would vanish. */
  filter: drop-shadow(2px 0 var(--navy)) drop-shadow(-2px 0 var(--navy)) drop-shadow(0 2px var(--navy)) drop-shadow(0 -2px var(--navy));
  height: 32px;
  image-rendering: pixelated;
  transform-origin: 50% 100%;
  width: 32px;
}
.brush { animation: dab var(--dab) -1.5s infinite; height: 22px; left: 22px; position: absolute; top: -4px; transform-origin: 0 100%; width: 22px; }
.brush svg { inset: 0; position: absolute; }

/* Each round begins as the brush touches the blob, which is when the colours change. */
@keyframes dab {
  0%, 12% { transform: translate(-12px, 6px) rotate(-14deg); }
  6% { transform: translate(-4px, 9px) rotate(10deg); }
  18% { transform: translate(-10px, 1px) rotate(12deg); }
  26%, 86% { transform: none; }
  93% { transform: translate(2px, -4px) rotate(14deg); }
  100% { transform: translate(-12px, 6px) rotate(-14deg); }
}
@keyframes painted {
  0%, 28%, 98% { transform: none; }
  5% { transform: scale(1.1, 0.86); }
  12% { transform: scale(0.95, 1.08); }
  19% { transform: scale(1.03, 0.97); }
}

.seat:focus-visible { --dab: 1.2s; }
.seat:focus-visible::before { background-size: 100% 100%; }
@media (hover: hover) {
  .seat:hover { --dab: 1.2s; }
  .seat:hover::before { background-size: 100% 100%; }
}

@media (max-width: 440px) {
  .brief { gap: 0; padding: 0 10px; }
  .brief .label { clip-path: inset(50%); height: 1px; overflow: hidden; position: absolute; width: 1px; }
}
@media (max-width: 380px) {
  .seat:not(.brief, .plain) { font-size: 15px; gap: 4px; padding: 0 10px 0 6px; }
}
</style>
