// Who sits in the hall besides our own audience: the newest blobs that visitors left.
import { reactive } from 'vue'
import { addEntry, newestEntries, newId } from './firebase.js'
import { AUDIENCE, SEATS } from './hall/createHall.js'
import { PALETTES } from './hall/palette.js'
import { log } from './trail.js'

export const MAX_LINE = 60
const OPEN = Array.from({ length: SEATS }, (_, n) => n).filter((n) => !AUDIENCE.includes(n))
const REMEMBER = 'ekip-seated'

// Some browsers block storage. Then a visitor can simply sit again.
function remembered() { try { return !!localStorage.getItem(REMEMBER) } catch { return false } }
function remember() { try { localStorage.setItem(REMEMBER, 'yes') } catch { /* blocked */ } }

// guests: newest first. mine: the one this visitor just seated.
export const visitors = reactive({ guests: [], mine: null, seated: remembered() })

// Two people can pick the same seat at the same time. The newer one keeps it, the other moves to a free one.
// In a full hall the oldest finds none and leaves.
function settle(guests) {
  const seats = new Map()
  const moving = []
  for (const g of guests) seats.has(g.seat) ? moving.push(g) : seats.set(g.seat, g)
  for (const g of moving) {
    const seat = OPEN.find((n) => !seats.has(n))
    if (seat !== undefined) seats.set(seat, { ...g, seat })
  }
  // Still newest first, so the last one is the oldest.
  return [...seats.values()]
}

export async function loadGuests() {
  try {
    const entries = await newestEntries('seats', OPEN.length)
    const guests = entries.map(({ blob, palette, seat, line }) => ({
      blob: [...blob.stringValue].map(Number), palette: palette.stringValue, seat: Number(seat.integerValue), line: line?.stringValue,
    }))
    visitors.guests = settle([...visitors.guests, ...guests.filter((g) => PALETTES[g.palette])])
  } catch (error) {
    // The hall still has our own audience.
    console.warn(error)
  }
}

const id = newId()
let seat

export async function takeSeat(blob, palette, line) {
  if (seat === undefined) {
    const free = OPEN.filter((n) => !visitors.guests.some((g) => g.seat === n))
    seat = free.length ? free[Math.floor(Math.random() * free.length)] : visitors.guests.at(-1).seat
  }
  const fields = { blob: { stringValue: blob.join('') }, palette: { stringValue: palette }, seat: { integerValue: String(seat) } }
  if (line) fields.line = { stringValue: line }
  await addEntry('seats', id, fields)
  remember()
  log('seat', seat + 1)
  const mine = { blob, palette, seat, line }
  visitors.guests = settle([mine, ...visitors.guests])
  visitors.mine = mine
  visitors.seated = true
}
