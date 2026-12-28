<script setup>
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import logo from './assets/enki-logo.svg'
import BridgeGame from './components/BridgeGame.vue'
import CinemaHall from './components/CinemaHall.vue'
import SubtitlePanel from './components/SubtitlePanel.vue'
import { headline } from './invitation.js'
import { useFilm } from './useFilm.js'

const film = useFilm()
const page = ref(null)
const frame = ref(null)

// The bridge game takes the place of the film, which waits where it was.
async function showGame(on) {
  film.held.game = on
  await nextTick()
  if (on) return
  fit()
  frame.value.querySelector('.game').focus()
}

// The biggest hall that fits the window without scrolling, in steps that keep its pixels square.
function fit() {
  const HALL = 320, FRAME_PADDING = 20
  const style = getComputedStyle(page.value)
  const room = page.value.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - FRAME_PADDING
  const pixel = 1 / Math.max(1, Math.round(devicePixelRatio))
  const setScale = (k) => { frame.value.style.width = `${HALL * k + FRAME_PADDING}px` }
  if (room < HALL * 2) return setScale(room / HALL)
  let k = Math.min(4, Math.floor(room / HALL / pixel) * pixel)
  setScale(k)
  while (k > 2 && page.value.offsetHeight > innerHeight) setScale(k -= pixel)
}

// The game keeps the width of the hall it replaced.
const refit = () => { if (!film.held.game) fit() }
onMounted(() => { fit(); document.fonts.ready.then(refit); addEventListener('resize', refit) })
onUnmounted(() => removeEventListener('resize', refit))
</script>

<template>
  <div ref="page" class="page">
    <img class="logo" :src="logo" alt="Enki" width="308" height="131">
    <main ref="frame" class="frame">
      <h1>{{ headline }}</h1>
      <BridgeGame v-if="film.held.game" @close="showGame(false)" />
      <template v-else>
        <CinemaHall :film="film" />
        <SubtitlePanel :film="film" @play="showGame(true)" />
      </template>
    </main>
  </div>
</template>

<style scoped>
.page { padding: 16px; }
.logo { display: block; height: auto; width: 84px; }
.frame {
  background: var(--navy);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow);
  display: grid;
  gap: 10px;
  margin: 12px auto 0;
  max-width: 100%;
  padding: 10px;
}
h1 { color: var(--sun); font: 700 clamp(18px, 2.6vw, 26px)/1.15 var(--pixel); padding: 2px 8px 0; }

/* With room beside the cinema, the logo sits in the corner and takes no height. */
@media (min-width: 900px) {
  .logo { left: 20px; position: absolute; top: 18px; width: 100px; }
  .frame { margin-top: 0; }
}
@media (min-width: 900px) and (max-height: 760px) {
  .page { padding-block: 8px; }
  .frame { gap: 8px; }
  h1 { font-size: 22px; }
}
</style>
