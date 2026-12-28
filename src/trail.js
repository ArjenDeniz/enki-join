// What the visitor did here, in the lines they read under the form. The same lines go with their note.
// The browser keeps them, so a visit on another day carries on from the last one.
import { reactive } from 'vue'
import { labels } from './invitation.js'

const KEEP = 'ekip-trail'
const MAX_LINES = 200

// Some browsers block storage. Then the trail lasts until a reload.
function kept() {
  try {
    const before = JSON.parse(localStorage.getItem(KEEP))
    return Array.isArray(before?.lines) ? before : null
  } catch { return null }
}
const before = kept()

// lines: { at, text, times }, at in seconds since that visit began. cut: the oldest lines made room.
export const trail = reactive({ lines: before?.lines ?? [], cut: before?.cut ?? false })

const arrived = Date.now()
const earlier = before?.spent ?? 0
let shown = document.hidden ? null : arrived, watched = 0

// Seconds with the page in front, over all visits.
function timeSpent() {
  return earlier + Math.round((watched + (shown ? Date.now() - shown : 0)) / 1000)
}

function keep() {
  try {
    localStorage.setItem(KEEP, JSON.stringify({ lines: trail.lines, cut: trail.cut, spent: timeSpent(), seen: Date.now() }))
  } catch { /* blocked */ }
}

// name: a "trail …" label. value fills its {gap}. The same thing done again counts up instead of adding a line.
export function log(name, value) {
  const text = labels[`trail ${name}`].replace(/\{\w+\}/, () => value)
  const last = trail.lines.at(-1)
  if (last?.text === text) last.times++
  else trail.lines.push({ at: Math.round((Date.now() - arrived) / 1000), text, times: 1 })
  if (trail.lines.length > MAX_LINES) { trail.lines.shift(); trail.cut = true }
  keep()
}

export const stamp = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
export const lineText = (line) => line.times > 1 ? `${line.text} ×${line.times}` : line.text
export function timeLine() {
  const s = timeSpent()
  return labels['trail time'].replace('{m}', Math.floor(s / 60)).replace('{s}', s % 60)
}

// What goes with the note, word for word what the visitor reads.
export function trailLines() {
  return [timeLine(), ...(trail.cut ? [labels['trail cut']] : []), ...trail.lines.map((line) => `${stamp(line.at)} ${lineText(line)}`)]
}

// "2 days ago", in the biggest unit that fits.
function ago(ms) {
  const units = [['day', 86400000], ['hour', 3600000], ['minute', 60000], ['second', 1000]]
  const [unit, size] = units.find(([, size]) => ms >= size) ?? units.at(-1)
  return new Intl.RelativeTimeFormat('en').format(-Math.max(1, Math.round(ms / size)), unit)
}

if (before) {
  // Closing the page looks like leaving the tab. "Came back" says the same.
  if (trail.lines.at(-1)?.text === labels['trail away']) trail.lines.pop()
  log('back', ago(Date.now() - before.seen))
} else log('arrived')

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (shown) watched += Date.now() - shown
    shown = null
    log('away')
  } else {
    shown = Date.now()
    log('returned')
  }
})
// The time spent since the last line would be lost otherwise.
addEventListener('pagehide', keep)
