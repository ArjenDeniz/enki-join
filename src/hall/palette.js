export const BRAND = {
  magenta: '#e63946', navy: '#1d3557', sun: '#fcbf49', aqua: '#a8dadc', off: '#f1faee', char: '#2b2d42',
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}

export function mix(a, b, t) {
  const to = hexToRgb(b)
  return '#' + hexToRgb(a).map((v, i) => Math.round(v + (to[i] - v) * t).toString(16).padStart(2, '0')).join('')
}

// What a visitor can paint a blob with. Each one also gets our dark and light, so the eyes stay readable.
// firestore.rules knows these names.
export const PALETTES = Object.fromEntries(Object.entries({
  // Plain navy would disappear against the floor of the hall.
  Enki: [BRAND.magenta, BRAND.sun, BRAND.aqua, mix(BRAND.navy, BRAND.aqua, 0.5)],
  Sunset: ['#ff6b6b', '#ff9f68', '#ffd6a5', '#6a4c93'],
  Garden: ['#2d6a4f', '#74c69a', '#d9ed92', '#bc6c25'],
  Candy: ['#ff8fab', '#cdb4db', '#a2d2ff', '#7b2cbf'],
}).map(([name, colours]) => [name, [null, ...colours, BRAND.char, BRAND.off]]))
