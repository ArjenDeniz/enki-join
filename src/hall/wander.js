// When the film ends, one blob leaves its seat and bounces out of the hall, up to the game button.
// Here is its way. Everything is measured in pixels of the hall, from its upper left corner.
import { shallowRef } from 'vue'
import { HALL, seatAt, WANDERER } from './createHall.js'
import { SIZE } from './wandererSprite.js'

const STRIDE = 17, BEND = 34

// Where the blob is right now, null while it sits. The hall draws the part inside, WanderingBlob.vue the rest.
export const wanderer = shallowRef(null)

const between = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y)

// Living things move in arcs, so every corner on the way becomes a curve.
function rounded(stops) {
  const line = [stops[0]]
  for (let i = 1; i < stops.length - 1; i++) {
    const [before, corner, after] = stops.slice(i - 1, i + 2)
    const a = between(corner, before, Math.min(0.5, BEND / distance(corner, before)))
    const b = between(corner, after, Math.min(0.5, BEND / distance(corner, after)))
    for (let t = 0; t <= 1; t += 0.125) line.push(between(between(a, corner, t), between(corner, b, t), t))
  }
  return [...line, stops.at(-1)]
}

// Every spot it lands on, from its seat to the button.
// button: its edges. edge: where the page ends, top and right.
export function landings(button, edge) {
  const seat = seatAt(WANDERER)
  const door = { x: Math.min(HALL.w + 12, edge.right - SIZE), y: seat.y }
  const stops = [seat, door]
  if (button.left - SIZE >= HALL.w - 8) {
    stops.push({ x: button.left - SIZE - 5, y: (button.top + button.bottom - SIZE) / 2 })
  } else if (button.top - SIZE >= edge.top) {
    // On a phone the button hangs above the hall. It climbs beside the hall and lands on top.
    stops.push({ x: door.x, y: button.bottom }, { x: button.right - SIZE - 6, y: button.top - SIZE + 1 })
  } else {
    stops.push({ x: door.x, y: button.bottom + 2 })
  }

  const line = rounded(stops)
  const lengths = line.slice(1).map((p, i) => distance(line[i], p))
  const total = lengths.reduce((a, b) => a + b, 0)
  const hops = Math.round(total / STRIDE)
  return Array.from({ length: hops + 1 }, (_, n) => {
    // Short hops at both ends, long ones in the middle: it starts and stops gently.
    const t = n / hops
    let left = total * (0.6 * t + 0.4 * t * t * (3 - 2 * t))
    for (let i = 0; i < lengths.length; i++) {
      if (left <= lengths[i] || i === lengths.length - 1) return between(line[i], line[i + 1], Math.min(1, left / lengths[i]))
      left -= lengths[i]
    }
  })
}

// Nothing sticks to the button or to the edge of the hall.
export function leavesSplat({ x, y }, button) {
  const beside = x + 1 >= HALL.w, above = y + SIZE + 2 <= 0
  const onButton = x + SIZE > button.left && x < button.right && y + SIZE + 2 > button.top && y + 10 < button.bottom
  return (beside || above) && !onButton
}
