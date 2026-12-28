// Draws the pixel cinema on a 320 x 200 canvas, ten frames a second.
// With reduced motion there is no loop: it redraws only when something changes.
import { makeBlob } from './blobs.js'
import { BRAND, mix } from './palette.js'
import { ARRIVE, CLAP, drawSoft, GASP, REST, TURN, WAVE } from './soft.js'
import { drawWanderer } from './wandererSprite.js'

const W = 320, H = 200, ROWS = 6, COLS = 12
export const HALL = { w: W, h: H }
export const SEATS = ROWS * COLS
const SCREEN = { x: 70, y: 12, w: 180, h: 56 }
const LENS = { x: 160, y: 185 }
const EXIT = { x: 25, y: 52 }
const FRAME = 100 // milliseconds
export const AUDIENCE = [1, 9, 14, 17, 27, 30, 34, 41, 50, 55, 62, 69]
const POPCORN_SEAT = 9
export const WANDERER = 34 // the seat of the one that goes out to play when the film ends
export const audienceBlob = (seat) => makeBlob(101 + AUDIENCE.indexOf(seat) * 17)

const { navy, aqua, char, magenta, sun, off } = BRAND
const mid = mix(navy, aqua, 0.5), deep = mix(navy, char, 0.7), floor = mix(navy, char, 0.5)
const aisle = mix(navy, char, 0.25), wall = mix(navy, aqua, 0.08), wallPanel = mix(navy, aqua, 0.16)
const stage = mix(navy, aqua, 0.26), curtain = mix(aqua, navy, 0.42), curtainDark = mix(aqua, navy, 0.68)

export const seatAt = (n) => {
  const row = Math.floor(n / COLS), col = n % COLS
  return { x: col < 6 ? 42 + col * 18 : 172 + (col - 6) * 18, y: 82 + row * 19, row }
}

export function createHall(canvas, { still }) {
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = false
  const blobs = new Map(AUDIENCE.map((seat) => [seat, audienceBlob(seat)]))
  let guests = new Map()
  const dust = Array.from({ length: 16 }, () => ({ t: Math.random(), s: Math.random(), v: 0.004 + Math.random() * 0.006 }))
  const state = { dim: false, watching: false, talking: null, clapping: false, waving: false, startled: false, countdown: false }
  const timers = {}
  const moves = new Map() // seat: the move it is making and the frame it starts
  const sides = new Map(AUDIENCE.map((seat) => [seat, 'front'])) // seat: which side of it we see
  let frame = 0, loop = null, wandering = null
  let dark = 0 // how far the lights are down, from 0 to 1

  const rect = (x, y, w, h, colour, alpha = 1) => {
    ctx.globalAlpha = alpha
    ctx.fillStyle = colour
    ctx.fillRect(x, y, w, h)
    ctx.globalAlpha = 1
  }

  function drawRoom() {
    rect(0, 0, W, H, wall)
    rect(0, 0, W, 4, deep)
    for (let x = 2; x < 52; x += 13) rect(x, 8, 9, 62, wallPanel)
    for (let x = 271; x < W; x += 13) rect(x, 8, 9, 62, wallPanel)
    drawWallLamp()
    rect(0, 76, W, H - 76, floor)
    rect(148, 76, 24, H - 76, aisle)
    for (let y = 98; y < H; y += 19) { rect(149, y, 1, 1, sun); rect(170, y, 1, 1, sun) }
    rect(40, 68, 240, 9, stage)
    rect(40, 68, 240, 1, mix(stage, aqua, 0.35))
    rect(SCREEN.x - 2, SCREEN.y - 2, SCREEN.w + 4, SCREEN.h + 4, deep)
  }

  // Glows while the lights are up. When they go down only the empty glass is left.
  function drawWallLamp() {
    const lit = 1 - dark
    rect(22, 21, 6, 6, mix(navy, aqua, 0.4), dark); rect(23, 22, 4, 4, deep, dark)
    rect(19, 18, 12, 12, sun, 0.18 * lit); rect(22, 21, 6, 6, sun, 0.35 * lit); rect(24, 23, 2, 2, sun, lit)
  }

  function drawCurtains() {
    rect(50, 3, 220, 7, curtainDark)
    for (let x = 52; x < 268; x += 6) rect(x, 9, 4, 1, curtainDark)
    for (const left of [50, 250]) for (let i = 0; i < 20; i++) {
      const fold = i % 4
      rect(left + i, 10, 1, fold === 1 ? 63 : 62, fold === 0 ? curtainDark : fold === 3 ? mix(curtain, aqua, 0.25) : curtain)
    }
    rect(50, 3, 220, 1, mix(curtainDark, aqua, 0.3))
  }

  function drawScreen() {
    const { x, y, w, h } = SCREEN
    rect(x - 8, y - 6, w + 16, h + 14, off, 0.12 * dark)
    rect(x, y, w, h, mix(off, aqua, 0.28 * (1 - dark)))
    if (!still && frame % 23 < 2) rect(x, y + ((frame * 7) % (h - 3)), w, 3, navy, 0.06)
    if (!state.countdown) return

    const cx = x + w / 2, cy = y + h / 2
    rect(x, y, w, h, mix(off, char, 0.18))
    rect(x, cy, w, 1, char); rect(cx, y, 1, h, char)
    ctx.strokeStyle = char
    for (const radius of [22, 17]) { ctx.beginPath(); ctx.arc(cx + 0.5, cy + 0.5, radius, 0, Math.PI * 2); ctx.stroke() }
    if (still) return
    ctx.globalAlpha = 0.25
    ctx.fillStyle = char
    ctx.beginPath(); ctx.moveTo(cx, cy)
    ctx.arc(cx, cy, 27, -Math.PI / 2, -Math.PI / 2 + ((frame % 10) / 10) * Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
  }

  const taken = () => [...blobs.keys(), ...guests.keys()]
  const wantedSide = (n) => (state.watching && !state.startled && state.talking !== n ? 'back' : 'front')
  const since = (n) => (moves.has(n) ? frame - moves.get(n).start : Infinity) // frames into its move, negative before it starts

  function move(n, shapes, delay = 0) { if (!still) moves.set(n, { shapes, start: frame + Math.round(delay) }) }

  // Nobody just flips around: they duck, and turn while they pop up again. Not all at once either.
  function turn(n) {
    if (!sides.has(n)) sides.set(n, wantedSide(n))
    if (sides.get(n) === wantedSide(n) || (n === WANDERER && wandering)) return
    if (!moves.has(n)) move(n, TURN, state.talking === n ? 0 : (n * 7) % 6)
    else if (since(n) >= 1) sides.set(n, wantedSide(n))
  }

  function shapeOf(n) {
    if (still) return state.waving && n % 4 < 2 ? [16, 16, 4] : REST
    return moves.get(n)?.shapes[since(n)] ?? ((frame + n * 5) % 14 < 7 ? REST : [16, 16, 1])
  }

  function drawAudience() {
    for (let n = 0; n < SEATS; n++) {
      const { x, y, row } = seatAt(n)
      const blob = blobs.get(n) ?? guests.get(n)
      if (n === WANDERER && wandering) drawWanderer(ctx, blob, wandering)
      else if (blob) {
        const shape = shapeOf(n), [, h, lift] = shape
        ctx.globalAlpha = 1
        drawSoft(ctx, blob[still ? wantedSide(n) : sides.get(n) ?? wantedSide(n)], x, y, shape)
        if (n === POPCORN_SEAT) {
          // The bucket follows half as high, and the popcorn flies on.
          const up = lift >> 1
          rect(x + 13, y + 6 - up, 4, 5, magenta); rect(x + 13, y + 5 - up, 4, 1, off)
          rect(x + 14, y + 4 - up, 2, 1, sun); rect(x + 14, y + 7 - up, 1, 4, off)
          if (lift > 2) { rect(x + 13, y + 4 - lift * 2, 1, 1, sun); rect(x + 16, y + 5 - lift * 2, 1, 1, off) }
        }
        if (state.clapping && (still || (frame + n) % 3 === 0)) { rect(x - 1, y + 6, 1, 1, off); rect(x + 16, y + 5, 1, 1, sun) }
        if (state.startled && since(n) >= 2) {
          const top = y + 10 - h - lift
          rect(x + 7, top, 2, 3, sun); rect(x + 7, top + 4, 2, 1, sun)
        }
      }
      const depth = (5 - row) * 0.05
      const back = mix(mix(aqua, navy, 0.62), char, depth)
      rect(x, y + 11, 16, 7, back)
      rect(x, y + 11, 16, 1, mix(aqua, char, depth))
      rect(x + 1, y + 17, 14, 1, mix(back, char, 0.3))
    }
  }

  function drawBeam() {
    const { x, y, w, h } = SCREEN
    const light = ctx.createLinearGradient(LENS.x, LENS.y, LENS.x, 40)
    light.addColorStop(0, off); light.addColorStop(1, mix(off, aqua, 0.4))
    ctx.globalAlpha = (still ? 0.12 : 0.1 + ((frame * 37) % 7) / 100) + 0.06 * dark
    ctx.fillStyle = light
    ctx.beginPath()
    ctx.moveTo(LENS.x - 1, LENS.y); ctx.lineTo(x, y + h); ctx.lineTo(x, y)
    ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(LENS.x + 1, LENS.y)
    ctx.fill()
    for (const d of dust) {
      const dx = (d.s - 0.5) * 2 * d.t * (w / 2 - 4)
      rect(Math.round(LENS.x + dx), Math.round(LENS.y - d.t * (LENS.y - y - 10)), 1, 1, off, 0.75 - 0.4 * d.t)
    }
  }

  function drawProjector() {
    const x = 152, y = 186
    // The reels turn as long as the film runs.
    const [dx, dy] = [[2, 0], [5, 2], [3, 5], [0, 3]][still || !state.dim ? 0 : (frame >> 1) % 4]
    for (const reel of [1, 9]) {
      rect(x + reel, y - 7, 6, 6, char); rect(x + reel + 2, y - 5, 2, 2, mid)
      rect(x + reel + dx, y - 7 + dy, 1, 1, aqua)
    }
    rect(x, y, 16, 9, char)
    rect(x + 1, y + 1, 14, 1, mix(char, aqua, 0.3))
    rect(x + 6, y - 1, 4, 2, mid)
    rect(x + 7, y - 1, 2, 1, still || frame % 10 < 5 ? off : sun)
    rect(x + 2, y + 4, 2, 2, magenta)
  }

  function drawExit() {
    // The word on it comes from the page, so it can be read and translated.
    rect(10, 44, 30, 16, magenta, 0.18 + 0.12 * dark)
    rect(12, 46, 26, 12, off)
    rect(13, 47, 24, 10, magenta)
  }

  function draw() {
    drawRoom(); drawCurtains(); drawScreen(); drawAudience()
    rect(0, 72, W, H - 72, deep, 0.5 * dark); rect(0, 0, 50, 72, deep, 0.5 * dark); rect(270, 0, 50, 72, deep, 0.5 * dark)
    drawBeam(); drawProjector(); drawExit()
  }

  function tick() {
    frame++
    for (const d of dust) { d.t += d.v; if (d.t > 1) { d.t = 0; d.s = Math.random() } }
    // The lights go down and up like in a real cinema, quickly at first and then gently.
    dark += (state.dim - dark) * 0.3
    if (Math.abs(state.dim - dark) < 0.02) dark = +state.dim
    for (const [n, { shapes }] of moves) if (since(n) >= shapes.length) moves.delete(n)
    taken().forEach(turn)
    draw()
  }

  function run(on) {
    clearInterval(loop)
    loop = on && !still ? setInterval(tick, FRAME) : null
  }
  const set = (key, value) => { state[key] = value; draw() }
  const setFor = (key, ms) => {
    clearTimeout(timers[key])
    set(key, true)
    timers[key] = setTimeout(() => set(key, false), ms)
  }

  draw()
  return {
    run,
    invite: (seated) => { guests = new Map(seated); draw() }, // pairs of a seat and a blob
    dim: (on) => { if (still) dark = +on; set('dim', on) },
    watch: (on) => set('watching', on), // eyes on the screen, backs to us
    wander: (pose) => { wandering = pose; draw() }, // the one that left its seat, null once it is back
    talk: (seat) => { if (seat !== null) move(seat, TURN); set('talking', seat) }, // this one turns around to answer
    // Somebody new drops into this seat. Says how many milliseconds that takes.
    arrive: (seat) => {
      if (still) return 0
      sides.set(seat, 'front')
      move(seat, ARRIVE)
      set('talking', seat)
      return ARRIVE.length * FRAME
    },
    countdown: (on) => set('countdown', on),
    clap: () => { for (const n of taken()) move(n, CLAP, n % 3); setFor('clapping', 2000) },
    // Whoever sits closest to the exit jumps first.
    startle: () => {
      for (const n of taken()) move(n, GASP, Math.hypot(seatAt(n).x - EXIT.x, seatAt(n).y - EXIT.y) / 60)
      setFor('startled', 3000)
    },
    wave: () => {
      if (still) return setFor('waving', 1200)
      const far = (n) => Math.hypot(seatAt(n).x - 8, (seatAt(n).y - 120) * 1.4) / 16
      const first = Math.min(...taken().map(far)) // answers the click at once
      for (const n of taken()) move(n, WAVE, far(n) - first)
    },
    destroy: () => { run(false); Object.values(timers).forEach(clearTimeout) },
  }
}
