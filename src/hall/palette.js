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
