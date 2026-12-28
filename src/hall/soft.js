// Soft bodies for the audience, animated after Disney's principles like the wandering blob.
// A shape is [width, height, lift] in pixels. A move is a list of shapes, one for each frame.
// Before every jump they duck, in the air they stretch, and a landing flattens them for a moment.
const SIZE = 16

export const REST = [16, 16, 0]
export const FLAT = [19, 13, 0]
const DUCK = [18, 14, 0], TALL = [15, 17, 0]

// Stands on its spot whatever its shape, because it grows and shrinks from the ground.
export function drawSoft(ctx, img, x, y, [w, h, lift]) {
  ctx.drawImage(img, x + Math.round((SIZE - w) / 2), y + SIZE - h - lift, w, h)
}

// In the hall, ten frames a second.
export const TURN = [DUCK, [14, 18, 2], [17, 15, 0]]
export const WAVE = [DUCK, [18, 13, 0], [14, 19, 4], [15, 18, 6], [16, 16, 4], DUCK, TALL]
export const GASP = [DUCK, FLAT, [14, 18, 4], [15, 18, 5], [16, 16, 5], [16, 16, 2], FLAT, TALL]
// The applause dies down instead of stopping.
export const CLAP = [4, 4, 3, 3, 2, 1].flatMap((high) => [DUCK, [15, 17, high], [16, 16, Math.ceil(high / 2)]])
// Drops into its seat, faster and faster, and wobbles out.
export const ARRIVE = [[16, 16, 54], [16, 16, 50], [15, 17, 38], [14, 19, 18], [20, 11, 0], FLAT, [14, 18, 3], [17, 15, 0], TALL]

// At the bridge, twenty frames a second.
export const HOP = [FLAT, DUCK, [14, 18, 2], [15, 17, 4], [16, 16, 5], [15, 17, 4], [14, 18, 2]]
export const SETTLE = [FLAT, FLAT, DUCK, TALL, TALL]
export const CHEER = [DUCK, [14, 18, 3], [15, 17, 5], [16, 16, 6], [15, 17, 5], [14, 18, 3], FLAT]
