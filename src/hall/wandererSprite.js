// How the wandering blob moves and looks: a soft ball, animated after Disney's principles.
// Its volume stays the same while it squashes and stretches, and its top follows a moment behind the rest.
import { BRAND, mix } from './palette.js'

export const SIZE = 16
export const GROUNDED = 0.3 // the part of a hop it spends on the ground, gathering strength
const HOP = 7, LEAP = 12 // how high it goes. Leaving the seat and reaching the end are leaps.
const IDLE = 9 // hops between two little jumps while it waits

// Width and height in pixels. drag: how far the top trails behind, 1 is towards where it came from.
const REST = [16, 16, 0], CROUCH = [18, 14, 0], DEEP = [20, 13, 0]
const LAND = [20, 13, -1], PUSH = [14, 18, 0], RISE = [14, 18, 1], FLOAT = [16, 16, 0], FALL = [14, 18, 1]

const inShape = (spot, [w, h, drag], more) => ({ x: spot.x, y: spot.y, w, h, drag, lift: 0, ...more })
// Plays shapes one after another. Each step is [until when, shape].
const pick = (steps, t) => steps.find(([until]) => t < until)?.[1] ?? steps.at(-1)[1]

// Between two landings. part runs from 0, touching the ground, to 1, just before the next landing.
export function hopping(from, to, part, leap) {
  if (part < GROUNDED) return inShape(from, pick([[0.1, LAND], [0.2, CROUCH], [GROUNDED, PUSH]], part))
  const air = (part - GROUNDED) / (1 - GROUNDED)
  const direction = Math.abs(to.x - from.x) < 3 ? 0 : Math.sign(to.x - from.x)
  const [w, h, drag] = pick([[0.3, RISE], [0.7, FLOAT], [1, FALL]], air)
  return {
    x: from.x + (to.x - from.x) * air, y: from.y + (to.y - from.y) * air,
    w, h, drag: drag * direction, lift: (leap ? LEAP : HOP) * 4 * air * (1 - air),
  }
}

// Still in its seat, it sinks down before the big leap. t runs from 0 to 1.
export const gathering = (seat, t) => inShape(seat, pick([[0.25, [17, 15, 0]], [0.5, CROUCH], [1, DEEP]], t))

// The last landing wobbles out. Then it waits, and jumps a little now and then.
export function resting(spot, hops) {
  if (hops < 1) return inShape(spot, pick([[0.15, DEEP], [0.3, CROUCH], [0.5, PUSH], [0.75, [17, 15, 0]], [1, REST]], hops))
  const t = hops === Infinity ? 0 : hops % IDLE
  if (t < IDLE - 2) return inShape(spot, REST)
  if (t < IDLE - 1.5) return inShape(spot, CROUCH)
  if (t < IDLE - 1) return hopping(spot, spot, GROUNDED + ((t - IDLE + 1.5) / 0.5) * (1 - GROUNDED))
  return inShape(spot, pick([[0.15, LAND], [0.4, CROUCH], [0.6, [15, 17, 0]], [1, REST]], t - IDLE + 1))
}

export function drawWanderer(ctx, blob, { x, y, w, h, drag, lift }) {
  ctx.imageSmoothingEnabled = false
  if (lift) {
    // The shadow stays on the ground and shrinks as the blob rises.
    const wide = lift > HOP / 2 ? 8 : 12
    ctx.globalAlpha = 0.22
    ctx.fillStyle = BRAND.navy
    ctx.fillRect(Math.round(x) + (SIZE - wide) / 2, Math.round(y) + 14, wide, 2)
    ctx.globalAlpha = 1
  }
  const left = Math.round(x + (SIZE - w) / 2), top = Math.round(y + SIZE - h - lift)
  for (let row = 0; row < h; row++) {
    const behind = row < h * 0.25 ? 2 : row < h * 0.45 ? 1 : 0
    ctx.drawImage(blob.front, 0, Math.floor(((row + 0.5) * SIZE) / h), SIZE, 1, left - drag * behind, top + row, w, 1)
  }
}

// What a landing leaves behind: a round puddle in the blob's yellow (s) with some light on it (l), and loose drops.
const SPLATS = [
  ['..ssssssss....', '.sllssssssss..', 'sslssssssssss.', 'sssssssssssss.', '.sssssssssss..', '..ssssssss....'],
  ['...........ss.', '.sssssss...ss.', 'sllssssss.....', 'slsssssss.....', 'sssssssss.....', '.sssssss......'],
  ['...ssssssss...', '..sllsssssss..', '..slssssssss..', '..ssssssssss..', '...ssssssss...', 'ss............', 'ss............'],
]
const INK = { s: BRAND.sun, l: mix(BRAND.sun, BRAND.off, 0.7) }

// age: hops since the landing. At first drops fly up on both sides.
export function drawSplat(ctx, spot, n, age) {
  const x = Math.round(spot.x) + 1, y = Math.round(spot.y) + 11
  SPLATS[n % SPLATS.length].forEach((line, dy) => [...line].forEach((c, dx) => {
    if (c === '.') return
    ctx.fillStyle = INK[c]
    ctx.fillRect(x + dx, y + dy, 1, 1)
  }))
  if (age > 0.5) return
  const out = Math.round(age * 10), up = Math.round(5 * 4 * age * 2 * (1 - age * 2))
  ctx.fillStyle = INK.s
  ctx.fillRect(x - 2 - out, y + 2 - up, 2, 2)
  ctx.fillRect(x + 14 + out, y + 2 - up, 2, 2)
  ctx.fillRect(x + 14 + Math.round(out / 2), y - 2 - up, 1, 1)
}
