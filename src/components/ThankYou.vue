<script setup>
import { onMounted, ref } from 'vue'
import { makeBlob, makeGuest } from '../hall/blobs.js'
import { PALETTES } from '../hall/palette.js'
import { labels } from '../invitation.js'
import { visitors } from '../seats.js'

// Whoever took a seat on this visit is thanked by their own blob, everybody else by one of ours.
const SIZE = 16, OURS = 26
const canvas = ref(null)

onMounted(() => {
  const { mine } = visitors
  const blob = mine ? makeGuest(mine.blob, PALETTES[mine.palette]) : makeBlob(OURS)
  canvas.value.getContext('2d').drawImage(blob.front, 0, 0)
})
</script>

<template>
  <span class="thanks">
    <canvas ref="canvas" :width="SIZE" :height="SIZE" aria-hidden="true" />
    <span class="bubble">{{ labels['form sent'] }}</span>
  </span>
</template>

<style scoped>
.thanks { align-items: center; display: flex; gap: 20px; padding-top: 18px; }
canvas {
  animation: land 0.7s backwards, cheer 0.7s 0.8s 4;
  /* An outline, because a visitor may have painted theirs in the colour of the card. */
  filter: drop-shadow(2px 0 var(--navy)) drop-shadow(-2px 0 var(--navy)) drop-shadow(0 2px var(--navy)) drop-shadow(0 -2px var(--navy));
  flex: none;
  height: 64px;
  image-rendering: pixelated;
  transform-origin: 50% 100%;
  width: 64px;
}
.bubble {
  animation: pop 0.28s 0.6s ease-out backwards;
  box-shadow: 0 -3px var(--navy), 0 3px var(--navy), -3px 0 var(--navy), 3px 0 var(--navy);
  color: var(--navy);
  font: 500 18px/1.25 var(--pixel);
  padding: 8px 12px;
  transform-origin: 0 50%;
}

/* Drops onto the card, jumps for joy a few times and then sits still. */
@keyframes land {
  from { opacity: 0; transform: translateY(-48px) scale(0.92, 1.1); animation-timing-function: ease-in; }
  50% { opacity: 1; transform: scale(1.22, 0.74); }
  72% { transform: translateY(-6px) scale(0.94, 1.08); }
  88% { transform: scale(1.06, 0.94); }
}
@keyframes cheer {
  0%, 100% { transform: none; }
  18% { transform: scale(1.14, 0.84); }
  48% { transform: translateY(-14px) scale(0.94, 1.08); }
  76% { transform: scale(1.12, 0.86); }
}

/* Two even lines instead of one word left over. */
@media (max-width: 440px) {
  .bubble { max-width: 192px; }
}
</style>
