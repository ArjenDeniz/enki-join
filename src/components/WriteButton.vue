<script setup>
import { labels } from '../invitation.js'
import PixelIcon from './PixelIcon.vue'

// With an address it is a link.
defineProps({ href: { type: String, default: null } })
</script>

<template>
  <component :is="href ? 'a' : 'button'" class="button letter" :href="href" :type="href ? null : 'button'">
    {{ labels['write button'] }}
    <span class="stamp" aria-hidden="true"><PixelIcon name="stamp" /></span>
  </component>
</template>

<style scoped>
.letter {
  background: none;
  border-radius: 4px;
  color: var(--navy);
  flex: none;
  font: 700 17px/1 var(--pixel);
  gap: 8px;
  isolation: isolate;
  min-height: 36px;
  padding: 0 7px 0 12px;
  position: relative;
  white-space: nowrap;
}

/* An envelope: plain paper with a stamp. */
.letter::before {
  background: var(--off);
  clip-path: polygon(
    2px 0, calc(100% - 2px) 0, calc(100% - 2px) 2px, 100% 2px, 100% calc(100% - 2px), calc(100% - 2px) calc(100% - 2px),
    calc(100% - 2px) 100%, 2px 100%, 2px calc(100% - 2px), 0 calc(100% - 2px), 0 2px, 2px 2px
  );
  content: "";
  inset: 0;
  position: absolute;
  z-index: -1;
}

/* The two layers of lines stick out from under the middle and make the teeth of the stamp. */
.stamp {
  animation: stick 0.45s 0.15s ease-in backwards;
  background:
    linear-gradient(var(--magenta) 0 0) 50% / calc(100% - 4px) calc(100% - 4px) no-repeat,
    repeating-linear-gradient(90deg, transparent 0 2px, var(--magenta) 0 4px),
    repeating-linear-gradient(transparent 0 2px, var(--magenta) 0 4px);
  color: var(--off);
  display: grid;
  flex: none;
  height: 22px;
  place-items: center;
  transform-origin: 100% 50%; /* grows into the envelope, never past its edge */
  width: 26px;
}
.stamp svg { height: 14px; transform-origin: 50% 100%; width: 18px; }

/* Lands on the envelope when the button appears. */
@keyframes stick {
  from { opacity: 0; transform: translateY(-14px) scale(1.5) rotate(16deg); }
  60% { opacity: 1; transform: scale(0.88); }
  80% { transform: scale(1.06); }
}
/* The blob on the stamp cannot wait to be sent. */
@keyframes hop {
  0%, 60%, 100% { transform: none; }
  15% { transform: scale(1.12, 0.8); }
  35% { transform: translateY(-4px) scale(0.94, 1.1); }
  50% { transform: scale(1.08, 0.88); }
}
.letter:focus-visible svg { animation: hop 0.9s infinite; }
@media (hover: hover) {
  .letter:hover svg { animation: hop 0.9s infinite; }
}

@media (max-width: 359px) {
  .letter { font-size: 15px; gap: 6px; padding: 0 6px 0 9px; }
}
@media (max-width: 350px) {
  .letter { padding: 0 9px; }
  .stamp { display: none; }
}
</style>
