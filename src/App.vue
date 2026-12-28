<script setup>
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import logo from './assets/enki-logo.svg'
import ApplicationForm from './components/ApplicationForm.vue'
import BridgeGame from './components/BridgeGame.vue'
import CinemaHall from './components/CinemaHall.vue'
import PixelIcon from './components/PixelIcon.vue'
import SeatPopup from './components/SeatPopup.vue'
import SubtitlePanel from './components/SubtitlePanel.vue'
import TrailCard from './components/TrailCard.vue'
import WanderingBlob from './components/WanderingBlob.vue'
import { headline, labels } from './invitation.js'
import { loadGuests } from './seats.js'
import { log } from './trail.js'
import { useFilm } from './useFilm.js'

const film = useFilm()
const page = ref(null)
const frame = ref(null)
const gameButton = ref(null)
const cinema = ref(null)
loadGuests()

// The bridge game takes the place of the film, which waits where it was.
async function showGame(on) {
  log(on ? 'game' : 'game closed')
  film.held.game = on
  await nextTick()
  if (on) return
  fit()
  gameButton.value.focus()
}

// From the finished bridge straight to the form.
async function write() {
  await showGame(false)
  log('write')
  const form = document.getElementById('why-enki')
  form.scrollIntoView()
  form.focus({ preventScroll: true })
}

// The biggest hall that fits the window without scrolling, in steps that keep its pixels square.
function fit() {
  const HALL = 320, FRAME_PADDING = 20, CORNERS = 290
  const style = getComputedStyle(page.value)
  // In a wide window the logo and the game button sit beside the cinema.
  const beside = matchMedia('(min-width: 1000px)').matches ? CORNERS : 0
  const room = page.value.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - FRAME_PADDING - beside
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
    <button v-if="!film.held.game" ref="gameButton" type="button" class="play" @click="showGame(true)">
      <PixelIcon name="game" />{{ labels['game button'] }}
    </button>
    <main ref="frame" class="frame">
      <h1>{{ headline }}</h1>
      <BridgeGame v-if="film.held.game" @close="showGame(false)" @write="write" />
      <template v-else>
        <CinemaHall ref="cinema" :film="film" />
        <SubtitlePanel :film="film" @sit="film.held.seat = true" />
      </template>
    </main>
    <WanderingBlob :film="film" :hall="cinema?.$el" :button="gameButton" />
    <SeatPopup v-if="film.held.seat" @close="film.held.seat = false" />
  </div>
  <ApplicationForm />
  <TrailCard />
</template>

<style scoped>
.page { padding: 16px; position: relative; }
.logo { display: block; height: auto; width: 84px; }
.play { background: var(--navy); gap: 8px; position: absolute; right: 16px; top: 20px; }
.play svg { height: 13px; width: 18px; }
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
@media (min-width: 1000px) {
  .logo { left: 20px; position: absolute; top: 18px; width: 100px; }
  .play { right: 20px; top: 18px; }
  .frame { margin-top: 0; }
}
@media (min-width: 900px) and (max-height: 760px) {
  .page { padding-block: 8px; }
  .frame { gap: 8px; }
  h1 { font-size: 22px; }
}
</style>
