<script setup>
import { computed, onUnmounted, ref } from 'vue'
import { labels } from '../invitation.js'
import PixelIcon from './PixelIcon.vue'

const props = defineProps({ dim: Boolean })
const emit = defineEmits(['lights', 'clap', 'wave'])

const reactions = computed(() => [
  { event: 'lights', icon: props.dim ? 'bulb' : 'bulbLit', label: props.dim ? labels['lights up'] : labels['lights dim'] },
  { event: 'clap', icon: 'clap', label: labels.clap },
  { event: 'wave', icon: 'wave', label: labels.wave },
])

// Touch has no hover, so a tap shows the label for a moment.
const tapped = ref(null)
let timer
function onTap(e, event) {
  if (e.pointerType === 'mouse') return
  clearTimeout(timer)
  tapped.value = event
  timer = setTimeout(() => { tapped.value = null }, 1400)
}
onUnmounted(() => clearTimeout(timer))
</script>

<template>
  <div class="reactions">
    <button
      v-for="r in reactions" :key="r.event" type="button"
      :aria-label="r.label" :class="{ tapped: tapped === r.event }"
      @click="emit(r.event)" @pointerup="onTap($event, r.event)"
    >
      <PixelIcon :name="r.icon" />
      <span class="tip" aria-hidden="true">{{ r.label }}</span>
    </button>
  </div>
</template>

<style scoped>
.reactions {
  display: grid;
  gap: 8px;
  position: absolute;
  right: clamp(1px, 1.6cqw, 14px);
  top: clamp(6px, 2.4cqw, 18px);
  z-index: 2;
}
button {
  background: color-mix(in srgb, var(--navy) 88%, transparent);
  height: 40px;
  padding: 0;
  position: relative;
  width: 40px;
}
.tip {
  background: var(--off);
  border-radius: var(--radius-pill);
  color: var(--navy);
  font: 500 14px/1 var(--text);
  opacity: 0;
  padding: 8px 12px;
  pointer-events: none;
  position: absolute;
  right: calc(100% + 8px);
  transition: opacity var(--quick);
  white-space: nowrap;
}
button:focus-visible .tip, .tapped .tip { opacity: 1; }
@container (max-width: 330px) {
  button { height: 34px; min-height: 34px; width: 34px; }
}
@media (hover: hover) {
  button:hover { background: var(--sun); color: var(--char); }
  button:hover .tip { opacity: 1; }
}
</style>
