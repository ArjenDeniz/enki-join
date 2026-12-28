// Draws the bridge game on a 320 x 200 canvas, twenty frames a second, in the style of the cinema hall.
// With reduced motion there is no loop: it redraws only when a plank is laid.
import { makeBlob } from '../hall/blobs.js'
import { BRAND, mix } from '../hall/palette.js'

const W = 320, H = 200
const GROUND = 128, LEFT = 96, RIGHT = 224 // the two edges the bridge hangs between
export const SPAN = 5 // planks in the whole bridge
const SLOT = (RIGHT - LEFT) / SPAN, PLANK = Math.round(SLOT) - 2, CARRY_Y = GROUND - 50
const LOW = GROUND - 18, HIGH = LOW - 28 // the event island climbs in two steps
const HOME = [238, 258, 274, 290, 306], AWAY = [10, 26, 42, 60, 78] // where the audience stands before and after
const POPCORN_BLOB = 2

const { magenta, navy, sun, aqua, off, char } = BRAND
const deep = mix(navy, char, 0.7), floor = mix(navy, char, 0.5), wall = mix(navy, aqua, 0.08)
const stage = mix(navy, aqua, 0.26), edge = mix(stage, aqua, 0.35), curtainDark = mix(magenta, navy, 0.45)
const pebble = mix(sun, off, 0.25)
const PLANKS = [[off, magenta], [aqua, sun], [aqua, magenta], [off, sun], [off, sun, true]] // colour, ends, stripe

// The picture on the easel: a sun over two hills.
const INK = { a: aqua, s: sun, m: magenta, n: navy }
const PICTURE = [
  'aaaaaaaaaaaaaaaa', 'aaaaaaaaaassssaa', 'aaaaaaaaassssssa', 'aaaaaaaaassssssa', 'aaaaaaaaassssssa', 'aaaammaaaassssaa',
  'aaammmmaaaaaaaaa', 'aammmmmmaaaannna', 'ammmmmmmmannnnnn', 'mmmmmmmmnnnnnnnn', 'mmmmmmnnnnnnnnnn', 'mmmmnnnnnnnnnnnn',
]
// The two masks of the theatre: one laughs, one cries.
const MASKS = [
  ['#########', '#########', '##..#..##', '#########', '##.###.##', '##.....##', '.#######.', '..#####..'],
  ['#########', '#########', '##..#..##', '#########', '###...###', '##.###.##', '.#######.', '..#####..'],
]

const along = (x) => (RIGHT - x) / (RIGHT - LEFT) // 0 at the audience, 1 at the event
const deckY = (t) => GROUND + Math.round(5 * Math.sin(Math.PI * t))
const railY = (t) => GROUND - 22 + Math.round(3 * Math.sin(Math.PI * t))
const slotX = (i) => RIGHT - (i + 0.5) * SLOT
const slotY = (i) => deckY((i + 0.5) / SPAN)
const standY = (x) => (x >= RIGHT || x <= LEFT ? GROUND : deckY(along(x)))

// Where a plank sits, in percent of the picture, for its button and speech bubble.
export const plankAt = (i) => ({ x: (slotX(i) / W) * 100, y: ((slotY(i) + 1.5) / H) * 100 })

// A blob with something on its head.
function performer(seed, hat = []) {
  const canvas = document.createElement('canvas')
  canvas.width = 16
  canvas.height = 20
  const ctx = canvas.getContext('2d')
  ctx.drawImage(makeBlob(seed).front, 0, 4)
  for (const [x, y, w, h, colour] of hat) { ctx.fillStyle = colour; ctx.fillRect(x, y, w, h) }
  return canvas
}
const CROWN = [[4, 3, 8, 3, sun], [4, 1, 2, 2, sun], [7, 1, 2, 2, sun], [10, 1, 2, 2, sun], [7, 4, 2, 1, magenta]]
const BERET = [[3, 4, 10, 3, magenta], [2, 5, 3, 2, magenta], [5, 3, 6, 1, magenta], [8, 2, 1, 1, magenta]]

// laid: how many planks are there already. onDone: the last plank has landed.
export function createBridge(canvas, { still, laid, onDone }) {
  const ctx = canvas.getContext('2d')
  const actor = performer(28, CROWN), pianist = performer(119), painter = performer(42, BERET)
  const audience = HOME.map((x, i) => ({ img: makeBlob(101 + i * 17).front, x, to: x, wait: 0, cheer: 0 }))
  const scout = audience[0] // walks out to the newest plank
  let n = 7
  const random = () => (n = (n * 16807) % 2147483647) / 2147483647
  const stars = Array.from({ length: 30 }, () => ({ x: Math.floor(random() * W), y: 6 + Math.floor(random() * 96), colour: random() < 0.25 ? sun : off }))
  let planks, done, falling, carrying, respawn, carryX, frame = 0, loop = null

  const rect = (x, y, w, h, colour, alpha = 1) => {
    ctx.globalAlpha = alpha
    ctx.fillStyle = colour
    ctx.fillRect(Math.round(x), Math.round(y), w, h)
    ctx.globalAlpha = 1
  }

  function drawSky() {
    rect(0, 0, W, H, wall)
    rect(0, 0, W, 4, deep)
    stars.forEach((s, i) => rect(s.x, s.y, 1, 1, s.colour, still || (frame + i * 7) % 61 > 4 ? 0.55 : 0.15))
    rect(0, 150, W, 50, deep, 0.35)
    rect(0, 174, W, 26, deep, 0.4)
  }

  function drawIsland(left) {
    for (const [w, y, h, colour] of [[96, 0, 10, stage], [92, 10, 16, floor], [85, 26, 20, mix(floor, deep, 0.5)], [76, 46, 26, deep]]) {
      rect(left ? 0 : W - w, GROUND + y, w, h, colour)
    }
    rect(left ? 0 : W - 96, GROUND, 96, 1, edge)
  }

  // Everything on the event island moves twice as fast once its audience arrives.
  function drawEvent() {
    const f = still ? 0 : frame * (done ? 2 : 1)
    for (const [y, w, h, light] of [[HIGH, 78, LOW - HIGH, 0.15], [LOW, 90, GROUND - LOW, 0.2]]) {
      rect(0, y, w, h, mix(navy, aqua, light))
      rect(0, y, w, 1, edge)
    }
    for (let i = 0; i < 11; i++) {
      const lit = still || (frame + i * 6) % (done ? 8 : 24) < (done ? 5 : 18)
      rect(4 + i * 8, LOW + 4, 2, 2, [sun, magenta, off][i % 3], lit ? 1 : 0.35)
    }
    drawTheatre(f); drawFilm(f); drawMusic(f); drawArt(f)
  }

  function drawTheatre(f) {
    const walk = Math.round(Math.sin(f / 18) * 5)
    rect(5, HIGH - 32, 38, 30, deep)
    for (let i = 0; i < 26; i++) rect(22 + walk - i * 0.3, HIGH - 29 + i, 4 + Math.round(i * 0.6), 1, sun, 0.22)
    ctx.drawImage(actor, 16 + walk, HIGH - 23 - (f % 12 < 6 ? 0 : 1))
    for (const x of [3, 37]) for (let i = 0; i < 8; i++) rect(x + i, HIGH - 30, 1, 27, i % 3 === 2 ? curtainDark : magenta)
    rect(3, HIGH - 35, 42, 6, magenta)
    rect(3, HIGH - 35, 42, 1, mix(magenta, off, 0.35))
    for (let i = 0; i < 7; i++) rect(4 + i * 6, HIGH - 29, 4, 1, sun)
    rect(1, HIGH - 3, 46, 3, mix(sun, char, 0.3))
    rect(1, HIGH - 3, 46, 1, sun)
    MASKS.forEach((mask, m) => mask.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === '#') rect(14 + m * 11 + x, HIGH - 45 + y + m, 1, 1, m ? aqua : sun)
    })))
  }

  function drawFilm(f) {
    for (let i = 0; i < 52; i++) rect(77 + i, HIGH - 17 - Math.round(i * 0.55), 1, 5 + Math.round(i * 0.45), sun, 0.42 * (1 - i / 52) ** 2)
    rect(62, HIGH - 9, 3, 9, off); rect(58, HIGH - 5, 2, 5, off); rect(67, HIGH - 5, 2, 5, off); rect(59, HIGH - 7, 9, 2, off)
    const holes = Math.floor(f / 5) % 2 ? [[-3, -3], [2, -3], [-3, 2], [2, 2]] : [[-1, -4], [-1, 3], [-4, -1], [3, -1]]
    for (const x of [55, 67]) {
      const y = HIGH - 31
      rect(x - 3, y, 7, 11, off); rect(x - 5, y + 2, 11, 7, off); rect(x - 4, y + 1, 9, 9, off)
      for (const [hx, hy] of holes) rect(x + hx, y + 5 + hy, 2, 2, navy)
      rect(x, y + 5, 1, 1, magenta)
    }
    rect(52, HIGH - 20, 20, 12, aqua); rect(52, HIGH - 10, 20, 2, mix(aqua, navy, 0.35))
    rect(55, HIGH - 17, 6, 5, navy); rect(64, HIGH - 16, 3, 3, magenta)
    rect(72, HIGH - 18, 3, 8, off); rect(75, HIGH - 17, 2, 6, sun)
  }

  function drawMusic(f) {
    const shade = mix(off, navy, 0.3)
    rect(6, LOW - 6, 8, 2, magenta); rect(9, LOW - 4, 2, 4, off)
    ctx.drawImage(pianist, 2, LOW - 26 - (f % 10 < 5 ? 0 : 1))
    for (let i = 0; i < 19; i++) {
      const lid = Math.round(i * 0.45)
      rect(23 + i, LOW - 18 - lid, 1, 2, off)
      rect(23 + i, LOW - 16 - lid, 1, lid, navy)
    }
    rect(38, LOW - 24, 1, 9, sun)
    rect(20, LOW - 16, 24, 6, off); rect(20, LOW - 11, 24, 1, shade)
    rect(16, LOW - 12, 7, 2, off)
    for (let i = 0; i < 3; i++) rect(17 + i * 2, LOW - 12, 1, 1, char)
    rect(16, LOW - 10, 28, 1, shade)
    rect(20, LOW - 9, 2, 9, off); rect(40, LOW - 9, 2, 9, off)
    for (let i = 0; i < 3; i++) {
      const age = still ? 8 + i * 9 : (f + i * 14) % 42
      const x = 22 + i * 8 + Math.round(Math.sin(age / 5) * 2), y = LOW - 24 - Math.round(age * 0.5)
      const colour = i === 1 ? aqua : sun, alpha = age > 32 ? (42 - age) / 10 : 1
      rect(x, y, 3, 2, colour, alpha); rect(x + 2, y - 5, 1, 5, colour, alpha); rect(x + 3, y - 5, 2, 2, colour, alpha)
    }
  }

  // The picture grows from the top, stays a while, and starts again.
  function drawArt(f) {
    const painted = still ? 192 : Math.floor(f / 2) % 300, busy = painted < 192
    rect(68, LOW - 9, 2, 9, sun); rect(84, LOW - 9, 2, 9, sun); rect(76, LOW - 27, 2, 4, sun)
    rect(67, LOW - 24, 20, 16, mix(sun, char, 0.25)); rect(68, LOW - 23, 18, 14, off)
    for (let i = 0; i < Math.min(192, painted); i++) {
      const x = i % 16, y = Math.floor(i / 16)
      rect(69 + x, LOW - 22 + y, 1, 1, INK[PICTURE[y][x]])
    }
    rect(66, LOW - 8, 22, 2, sun)
    ctx.drawImage(painter, 48, LOW - 20 - (!busy && f % 12 < 6 ? 1 : 0))
    const brushY = busy ? LOW - 21 + Math.floor(painted / 16) : LOW - 10, brushX = busy && f % 6 < 3 ? 63 : 62
    rect(brushX, brushY, 5, 1, off); rect(brushX + 5, brushY - 1, 2, 2, magenta)
  }

  // The words on both signs come from the page, as with the hall's exit sign.
  function drawSigns() {
    rect(28, GROUND + 2, 40, 16, magenta, 0.18); rect(30, GROUND + 4, 36, 12, off); rect(31, GROUND + 5, 34, 10, magenta)
    rect(268, 98, 2, GROUND - 98, deep); rect(302, 98, 2, GROUND - 98, deep)
    rect(258, 84, 56, 16, magenta, 0.18); rect(260, 86, 52, 12, off); rect(261, 87, 50, 10, magenta)
  }

  function drawPlank(centre, y, i) {
    const [colour, ends, stripe] = PLANKS[i % PLANKS.length], x = Math.round(centre - PLANK / 2)
    rect(x, y, PLANK, 3, colour)
    rect(x, y, 3, 3, ends); rect(x + PLANK - 3, y, 3, 3, ends)
    if (stripe) rect(x + PLANK / 2 - 1, y, 2, 3, navy)
    rect(x, y + 3, PLANK, 1, mix(colour, char, 0.45))
  }

  function drawBridge() {
    for (const x of [LEFT - 1, RIGHT]) { rect(x, GROUND - 26, 2, 26, off); rect(x - 1, GROUND - 28, 4, 3, sun) }
    for (let x = LEFT; x <= RIGHT; x++) { rect(x, railY(along(x)), 1, 1, off); rect(x, deckY(along(x)) + 3, 1, 1, off, 0.55) }
    for (let i = 1; i < SPAN; i++) {
      const t = i / SPAN
      rect(RIGHT - i * SLOT, railY(t) + 1, 1, deckY(t) + 2 - railY(t), off, 0.3)
    }
    planks.forEach((p, i) => {
      const x = slotX(i), y = slotY(i)
      drawPlank(x + p.dx, y, i)
      if (p.dust > 0) { rect(x - PLANK / 2 - 2, y - 1, 1, 1, off, 0.8); rect(x + PLANK / 2 + 1, y - 2, 1, 1, off, 0.8); rect(x, y - 3, 1, 1, sun, 0.8) }
    })
    if (done) return
    // The next free slot blinks, so it is clear where the plank belongs.
    const x = Math.round(slotX(planks.length) - PLANK / 2), y = slotY(planks.length), alpha = still || frame % 20 < 10 ? 0.55 : 0.25
    rect(x, y, PLANK, 1, off, alpha); rect(x, y + 3, PLANK, 1, off, alpha)
    rect(x, y + 1, 1, 2, off, alpha); rect(x + PLANK - 1, y + 1, 1, 2, off, alpha)
  }

  function drawPeople() {
    audience.forEach((b, i) => {
      let dy = still || (frame + i * 10) % 28 < 14 ? 0 : -1
      if (b.x !== b.to && b.wait <= 0) dy = frame % 4 < 2 ? -2 : 0
      if (b.cheer > 0) dy = (frame >> 1) % 2 ? -3 : 0
      const x = Math.round(b.x) - 8, y = standY(b.x) - 16 + dy
      ctx.drawImage(b.img, x, y)
      if (i !== POPCORN_BLOB) return
      rect(x + 13, y + 6, 4, 5, magenta); rect(x + 13, y + 5, 4, 1, off)
      rect(x + 14, y + 4, 2, 1, sun); rect(x + 14, y + 7, 1, 4, off)
    })
  }

  // The next plank hangs over its slot from a floating pebble.
  function drawCarrier() {
    if (falling) drawPlank(falling.x, falling.y, planks.length)
    if (done) return
    const x = Math.round(carryX), y = CARRY_Y + (still || frame % 24 < 12 ? 0 : 1)
    rect(x - 3, y - 12, 6, 3, pebble); rect(x - 2, y - 13, 4, 1, pebble); rect(x - 2, y - 9, 4, 1, mix(pebble, char, 0.3))
    if (!carrying) return
    rect(x - 4, y - 8, 1, 8, off, 0.6); rect(x + 3, y - 8, 1, 8, off, 0.6)
    drawPlank(x, y, planks.length)
  }

  function draw() {
    drawSky(); drawIsland(true); drawIsland(false); drawEvent(); drawSigns(); drawBridge(); drawPeople(); drawCarrier()
  }

  function land(x) {
    planks.push({ dx: x - slotX(planks.length), dust: 6 })
    done = planks.length === SPAN
    if (done) audience.forEach((b, i) => { b.to = AWAY[i]; b.wait = 10 + i * 9 })
    else { scout.to = slotX(planks.length - 1); respawn = 6 }
    audience.forEach((b) => { if (b !== scout) b.cheer = 12 })
    if (done) onDone()
  }

  function tick() {
    frame++
    if (!done) carryX += (slotX(planks.length) - carryX) * 0.35
    if (respawn > 0 && --respawn === 0) carrying = true
    if (falling) {
      falling.vy += 0.9
      falling.y += falling.vy
      if (falling.y >= slotY(planks.length)) { const { x } = falling; falling = null; land(x) }
    }
    for (const b of audience) {
      if (b.wait > 0) b.wait--
      else if (b.x !== b.to) {
        b.x += Math.sign(b.to - b.x) * Math.min(2, Math.abs(b.to - b.x))
        if (b.x === b.to && done) b.cheer = 48
      } else if (b.cheer > 0) b.cheer--
    }
    for (const p of planks) { p.dx = Math.abs(p.dx) < 1 ? 0 : p.dx * 0.5; if (p.dust > 0) p.dust-- }
    draw()
  }

  // Everyone and everything goes straight to its place, with this many planks laid.
  function reset(count) {
    planks = Array.from({ length: count }, () => ({ dx: 0, dust: 0 }))
    done = count === SPAN
    falling = null
    carrying = true
    respawn = 0
    carryX = slotX(Math.min(count, SPAN - 1))
    audience.forEach((b, i) => { b.x = b.to = (done ? AWAY : HOME)[i]; b.wait = 0; b.cheer = 0 })
    if (!done && count) scout.x = scout.to = slotX(count - 1)
    draw()
  }

  // Lets go of the carried plank. Says whether it did, so a sentence is kept only for a plank that is really laid.
  function lay() {
    if (done || falling || !carrying) return false
    if (still) {
      reset(planks.length + 1)
      if (done) onDone()
      return true
    }
    carrying = false
    falling = { x: Math.round(carryX), y: CARRY_Y, vy: 0 }
    return true
  }

  function run(on) {
    clearInterval(loop)
    loop = on && !still ? setInterval(tick, 50) : null
  }

  reset(laid)
  return { lay, reset, run, destroy: () => run(false) }
}
