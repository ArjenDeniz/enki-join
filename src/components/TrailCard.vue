<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { labels } from '../invitation.js'
import { lineText, stamp, timeLine, trail } from '../trail.js'

const list = ref(null)
const time = ref(timeLine())
const sent = computed(() => trail.lines.some((line) => line.text === labels['trail sent']))
let clock

const toEnd = () => { list.value.scrollTop = list.value.scrollHeight }

// A new line scrolls into view, unless the visitor has scrolled up to read.
watch(() => [trail.lines.length, trail.lines.at(-1).times], async () => {
  const el = list.value
  const atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 30
  await nextTick()
  if (atEnd) toEnd()
})

onMounted(() => {
  toEnd()
  clock = setInterval(() => { time.value = timeLine() }, 1000)
})
onUnmounted(() => clearInterval(clock))
</script>

<template>
  <section class="trail" aria-labelledby="trail-title">
    <h2 id="trail-title">{{ labels['trail title'] }}</h2>
    <p class="time">{{ time }}</p>
    <ol ref="list" tabindex="0" aria-labelledby="trail-title">
      <li v-if="trail.cut">{{ labels['trail cut'] }}</li>
      <li v-for="(line, i) in trail.lines" :key="i"><span>{{ stamp(line.at) }}</span>{{ lineText(line) }}</li>
    </ol>
    <p class="note">{{ sent ? labels['trail note sent'] : labels['trail note'] }}</p>
  </section>
</template>

<style scoped>
.trail {
  background: var(--navy);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow);
  margin: 0 auto 48px;
  max-width: 600px;
  padding: clamp(18px, 3vw, 28px);
  width: calc(100% - 32px);
}
h2 { font: 700 20px/1.2 var(--text); }
.time { color: var(--aqua); font-size: 14px; font-variant-numeric: tabular-nums; margin-top: 4px; }
ol {
  border-radius: 6px;
  font-size: 14px;
  list-style: none;
  margin: 12px 0;
  max-height: 220px;
  overflow: auto;
  overflow-wrap: anywhere;
  padding: 0;
}
li { display: flex; gap: 10px; padding: 1px 0; }
span { color: var(--sun); flex: none; font-variant-numeric: tabular-nums; }
.note { font-size: 14px; }
</style>
