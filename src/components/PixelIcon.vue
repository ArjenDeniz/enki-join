<script setup>
import { computed } from 'vue'

const props = defineProps({ name: { type: String, required: true } })

const ICONS = {
  play: ['##......', '####....', '######..', '########', '########', '######..', '####....', '##......'],
  pause: ['###..###', '###..###', '###..###', '###..###', '###..###', '###..###', '###..###', '###..###'],
  clap: ['.#...#...#.', '..#..#..#..', '...........', '...##.##...', '..###.###..', '..###.###..', '..###.###..', '..###.###..', '..###.###..', '...##.##...'],
  wave: ['.###....###.', '##.##..##.##', '#...####...#', '............', '............', '.###....###.', '##.##..##.##', '#...####...#'],
}
const grid = computed(() => ICONS[props.name])
const path = computed(() => grid.value.flatMap((row, y) => [...row].map((c, x) => (c === '#' ? `M${x} ${y}h1v1h-1z` : ''))).join(''))
</script>

<template>
  <svg :viewBox="`0 0 ${grid[0].length} ${grid.length}`" shape-rendering="crispEdges" aria-hidden="true"><path :d="path" /></svg>
</template>

<style scoped>
svg { fill: currentColor; height: 22px; width: 22px; }
</style>
