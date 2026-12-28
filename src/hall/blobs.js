// The audience: 16 x 16 pixel blobs, drawn from a seed so they look the same on every visit.
import { BRAND, mix } from './palette.js'

const { magenta, navy, sun, aqua, off, char } = BRAND
const EYE = 9, GLINT = 11
const PALETTE = [
  null, magenta, mix(magenta, sun, 0.33), mix(magenta, sun, 0.66), sun, off, aqua,
  mix(navy, aqua, 0.5), navy, char, mix(sun, off, 0.5), '#ffffff',
]
const BODIES = [[1, 2, 3, 4], [1, 2, 3, 4], [2, 3, 4, 10], [6, 6, 5, 5], [7, 6, 6, 5], [1, 1, 2, 2], [4, 4, 10, 10], [7, 7, 6, 6]]

function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function blobPixels(r) {
  const g = new Array(256).fill(0)
  const set = (x, y, v) => { g[Math.max(0, y) * 16 + x] = v }
  const body = BODIES[Math.floor(r() * BODIES.length)]
  const p1 = r() * 6.28, p2 = r() * 6.28, w1 = 0.45 + r() * 0.5, w2 = 0.2 + r() * 0.35
  const cx = 7.5 + (r() - 0.5) * 0.8, cy = 8.7, radius = 6.6 + r() * 0.5
  for (let y = 1; y < 16; y++) for (let x = 0; x < 16; x++) {
    const dx = x + 0.5 - cx, dy = (y + 0.5 - cy) * 1.05
    const a = Math.atan2(dy, dx)
    if (Math.hypot(dx, dy) < radius + w1 * Math.sin(a * 2 + p1) + w2 * Math.cos(a * 3 + p2)) {
      set(x, y, body[Math.min(3, Math.floor(((x + y) / 30) * 4))])
    }
  }

  const ex = Math.round((r() - 0.5) * 2), ey = Math.round(r() * 1.2 - 0.4), gap = r() < 0.3 ? 1 : 0
  for (const [x, y] of [[5 + ex - gap, 6 + ey], [9 + ex + gap, 6 + ey]]) {
    for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) set(x + ox, y + oy, EYE)
    set(x, y, GLINT)
  }

  const mx = 6 + ex, my = 9 + ey
  const mouth = [
    [[0, 0, EYE], [1, 1, EYE], [2, 1, EYE], [3, 0, EYE]],
    [[1, 1, EYE], [2, 1, EYE], [1, 0, 1], [2, 0, 1]],
    [[1, 0, EYE], [2, 0, EYE], [1, 1, EYE], [2, 1, EYE]],
  ][Math.floor(r() * 3)]
  for (const [x, y, v] of mouth) set(mx + x, my + y, v)
  if (r() < 0.4) { set(mx - 1, my, 1); set(mx + 4, my, 1) } // cheeks

  const top = (x) => { for (let y = 0; y < 16; y++) if (g[y * 16 + x]) return y; return 8 }
  const extra = Math.floor(r() * 7)
  if (extra === 0) { // beret
    const y = top(7)
    for (let x = 4; x <= 10; x++) set(x, y - 1, 8)
    for (let x = 5; x <= 9; x++) set(x, y - 2, 8)
    set(7, y - 3, 8)
  } else if (extra === 1) { // bow
    const y = top(11)
    for (const x of [10, 12]) { set(x, y, 1); set(x, y - 1, 1) }
    set(11, y, 4)
  } else if (extra === 2) { // antenna
    const y = top(8)
    for (let i = Math.max(0, y - 3); i < y; i++) set(8, i, EYE)
    set(8, y - 4, 4)
  } else if (extra === 3) { // glasses
    set(7 + ex, 7 + ey, EYE); set(8 + ex, 7 + ey, EYE)
  }
  return g
}

function paint(colourAt) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 16
  const ctx = canvas.getContext('2d')
  for (let i = 0; i < 256; i++) {
    const colour = colourAt(i)
    if (colour) { ctx.fillStyle = colour; ctx.fillRect(i % 16, Math.floor(i / 16), 1, 1) }
  }
  return canvas
}

// Seen from the front, and from the back in its main colour.
function bothSides(px, colours, eyes) {
  const counts = {}
  for (const v of px) if (v && !eyes.includes(v)) counts[v] = (counts[v] || 0) + 1
  const main = colours[Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0]] ?? off
  const shade = mix(main, navy, 0.35), rim = mix(main, off, 0.15)
  return {
    front: paint((i) => colours[px[i]]),
    back: paint((i) => px[i] && (i > 15 && px[i - 16] ? shade : rim)),
  }
}

export const makeBlob = (seed) => bothSides(blobPixels(random(seed)), PALETTE, [EYE, GLINT])

// A visitor's blob is 256 numbers from 0 (empty) to 6, each a place in one of the PALETTES.
export const DARK = 5, LIGHT = 6
export const makeGuest = (px, colours) => bothSides(px, colours, [DARK, LIGHT])

// Where each colour of our own blobs sits in a visitor's palette.
const TO_GUEST = [0, 1, 1, 2, 2, LIGHT, 3, 3, 4, DARK, 2, LIGHT]

// One of our kinds of blob, leaning left or right, for a visitor to start from.
export function randomGuest() {
  const px = blobPixels(random(Math.random() * 2 ** 32)).map((v) => TO_GUEST[v])
  return Math.random() < 0.5 ? px : px.map((_, i) => px[i - (i % 16) + 15 - (i % 16)])
}
