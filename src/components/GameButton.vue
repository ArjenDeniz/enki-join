<script setup>
import { labels } from '../invitation.js'

// A small rope bridge, like the one in the game: every word is a plank, and one of them is loose.
const words = labels['game button'].split(' ')
const loose = Math.floor(words.length / 2)
const sag = (i) => 2 * Math.round(2 * Math.sin((Math.PI * (i + 0.5)) / words.length))
</script>

<template>
  <button type="button" class="bridge" :aria-label="labels['game button']">
    <span v-for="(word, i) in words" :key="i" class="slot" :style="{ '--i': i, top: `${sag(i)}px` }">
      <span class="plank" :class="{ loose: i === loose }">{{ word }}</span>
    </span>
  </button>
</template>

<style scoped>
.bridge {
  --round: 9s;
  background: none;
  border-radius: 8px;
  color: var(--navy);
  font: 700 17px/1 var(--pixel);
  gap: 8px;
  min-height: 36px;
  padding: 0 14px;
  white-space: nowrap;
}

/* The two posts it hangs between. */
.bridge::before, .bridge::after {
  background: linear-gradient(var(--magenta) 0 0) 0 0 / 100% 4px no-repeat, linear-gradient(var(--navy) 0 0) 50% 0 / 4px 100% no-repeat;
  bottom: 0;
  content: "";
  position: absolute;
  top: 0;
  width: 8px;
}
.bridge::before { left: 0; }
.bridge::after { right: 0; }

/* A slot is a piece of the two ropes. They stay when the plank falls. */
.slot { animation: swing var(--round) infinite; display: block; position: relative; }
.slot::before {
  border: solid var(--navy);
  border-width: 2px 0;
  content: "";
  inset: 6px -10px;
  position: absolute;
}
.plank {
  background: linear-gradient(90deg, var(--magenta) 4px, transparent 0 calc(100% - 4px), var(--magenta) 0) var(--off);
  box-shadow: 0 -2px var(--navy), 0 2px var(--navy), -2px 0 var(--navy), 2px 0 var(--navy);
  display: block;
  padding: 3px 9px 4px;
  position: relative;
}
.loose { animation: replace var(--round) infinite; }

/* The loose plank tips over and falls, a new one drops in and the whole bridge gives way under it. */
@keyframes replace {
  0%, 74% { opacity: 1; transform: none; }
  76% { opacity: 1; transform: rotate(-12deg); }
  78% { opacity: 1; transform: rotate(9deg) translateY(2px); animation-timing-function: ease-in; }
  81% { opacity: 0; transform: rotate(24deg) translateY(22px); }
  81.1%, 88% { opacity: 0; transform: translateY(-20px); animation-timing-function: ease-in; }
  91%, 100% { opacity: 1; transform: none; }
}
@keyframes swing {
  0%, 91%, 100% { transform: none; }
  92% { transform: translateY(4px); }
  94% { transform: translateY(-2px); }
  96% { transform: translateY(2px); }
}

/* As if somebody ran across, one plank after the other. */
@keyframes cross {
  0%, 45%, 100% { transform: none; }
  15% { transform: translateY(4px); }
  30% { transform: translateY(-2px); }
}
.bridge:focus-visible .slot { animation: cross 0.9s calc(var(--i) * 0.13s) infinite; }
.bridge:focus-visible .loose { animation: none; }
@media (hover: hover) {
  .bridge:hover .slot { animation: cross 0.9s calc(var(--i) * 0.13s) infinite; }
  .bridge:hover .loose { animation: none; }
}
</style>
