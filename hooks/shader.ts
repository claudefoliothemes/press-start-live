// Press Start Live. PRIVATE: an unofficial fan theme after the Nintendo Entertainment System, so
// it is never part of the public themes repo. Nothing of Nintendo's is in it: no name, no logo,
// no seal, no lettering, and no character, tile, or level from any real game. Every square here
// is drawn from scratch, and the little game on the television is our own.
// A living room late at night in the 1980s, in chunky pixel art with a small palette. Right of
// the chat a wood-grain television stands on a low cabinet with its antenna up, and on the shelf
// under it sits the console: a light gray box with a darker stripe, a hinged door for the game,
// two ports, a red power light, and two buttons. Left of the chat the two-button controller lies
// on the carpet, its cord running off across the floor to the console, beside a beanbag, a stack
// of blank gray cartridges, and a bowl of popcorn under a window with the moon in it.
// On the television a small side-scrolling game plays itself: a wizard in a pointed hat runs
// over grass and dirt, jumps the water, and picks up stars, which the counter adds up. A pointer
// near the television, or over one of the two red buttons, makes the wizard hop, and whatever
// button the pointer is over lights up. A press is the old ritual: the picture breaks into
// garbled blocks, the screen blinks gray with the power light, and the game starts over. Now and
// then it does that by itself.
// "room" draws everything that holds still, once, a square to a texel; "state" keeps the last
// reset, the pointer, and the light the screen throws; "play" is the game, sixty squares by
// forty-five; the picture colors the squares, lights the room from the screen, and adds the glass.
import { abs, buffer, clamp, dt, exp, first, floor, fract, int, max, min, mix, mod, picture, pointers, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// The window is this many squares tall, and the room is drawn for windows up to this many wide.
const ROWS = 288
const WIDE = 1024
// The cabinet under the television: how wide it is, and how far its right side is from the
// window's. The game's screen starts this far in from the cabinet's left side, and this far up.
const STAND = 72
const GAP = 2
const SCREEN_X = 6
const SCREEN_Y = 130
const GW = 60
const GH = 45
// The game: how fast the land goes by, how long one stretch of it is (a star, then water with a
// star over it), and where the wizard runs.
const SPEED = 13
const STRETCH = 44
const HERO_X = 14
// The ritual a press starts, in seconds: garbled blocks, a blinking gray screen, a start card.
const RITUAL = 5
// How often it happens with nobody pressing.
const STORY = 110

const hash = (x: number, y: number) => fract(sin(x * 12.9898 + y * 78.233) * 43758.5453)
const box = (x: number, y: number, x0: number, x1: number, y0: number, y1: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1
// What the screen shows this long after a reset began: 0 the game, 1 and 2 garbled blocks, 3 a
// gray screen, 4 a dark one, 5 the start card. Nothing changes more than twice a second.
const phaseOf = (since: number) => (since >= RITUAL ? 0 : since < 0.6 ? 1 : since < 1.2 ? 2 : since < 4 ? (mod(floor((since - 1.2) / 0.7), 2) < 0.5 ? 3 : 4) : 5)
// A star five squares across, by how far a square is from its middle.
const isStar = (dx: number, dy: number) => (dy === 2 && dx === 0) || ((dy === 1 || dy === -1) && abs(dx) <= 1) || (dy === 0 && abs(dx) <= 2) || (dy === -2 && abs(dx) === 1)

// The room's colors.
// 0 ink, 1 to 3 wallpaper, 4 to 8 wood from dark to its shine, 9 to 12 carpet, 13 to 16 grays from
// light to dark, 17 charcoal, 18 and 19 red, 20 cream, 21 to 23 the beanbag's teal, 24 brass and
// popcorn, 25 the curtains, 26 and 27 the night outside, 28 the moon, 31 a button's glint, 32 the
// television's glass, 33 a curtain's folds.
const PAL = table([
  [0.051, 0.043, 0.086, 0],
  [0.125, 0.11, 0.25, 0],
  [0.153, 0.137, 0.302, 0],
  [0.216, 0.192, 0.416, 0],
  [0.18, 0.102, 0.071, 0],
  [0.337, 0.2, 0.122, 0],
  [0.49, 0.298, 0.165, 0],
  [0.659, 0.435, 0.235, 0],
  [0.812, 0.604, 0.353, 0],
  [0.141, 0.078, 0.188, 0],
  [0.208, 0.125, 0.247, 0],
  [0.271, 0.165, 0.318, 0],
  [0.361, 0.216, 0.404, 0],
  [0.824, 0.816, 0.788, 0],
  [0.663, 0.655, 0.639, 0],
  [0.486, 0.478, 0.494, 0],
  [0.294, 0.29, 0.322, 0],
  [0.141, 0.137, 0.165, 0],
  [0.878, 0.227, 0.149, 0],
  [0.541, 0.11, 0.086, 0],
  [0.937, 0.902, 0.824, 0],
  [0.118, 0.541, 0.518, 0],
  [0.239, 0.702, 0.651, 0],
  [0.078, 0.349, 0.361, 0],
  [0.941, 0.776, 0.282, 0],
  [0.812, 0.478, 0.173, 0],
  [0.075, 0.114, 0.322, 0],
  [0.141, 0.208, 0.498, 0],
  [0.875, 0.91, 1, 0],
  [0.184, 0.561, 0.306, 0],
  [0.106, 0.353, 0.212, 0],
  [0.949, 0.627, 0.706, 0],
  [0.039, 0.071, 0.078, 0],
  [0.561, 0.29, 0.125, 0],
])

// The game's colors.
// 0 black, 1 sky, 2 white, 3 pink, 4 far hills, 5 near hills, 6 and 7 grass, 8 and 9 dirt, 10 and
// 11 a star, 12 the hat, 13 skin, 14 the robe, 15 the gray of a blank screen, 16 and 17 water, 18
// boots and eye, 19 the sun.
const GPAL = table([
  [0.02, 0.02, 0.03, 0],
  [0.41, 0.816, 0.941, 0],
  [0.973, 0.973, 0.973, 0],
  [0.973, 0.69, 0.816, 0],
  [0.66, 0.596, 0.973, 0],
  [0.408, 0.314, 0.784, 0],
  [0.345, 0.816, 0.345, 0],
  [0.125, 0.565, 0.251, 0],
  [0.753, 0.471, 0.22, 0],
  [0.502, 0.251, 0.094, 0],
  [0.973, 0.878, 0.251, 0],
  [0.973, 0.596, 0.094, 0],
  [0.063, 0.659, 0.627, 0],
  [0.973, 0.847, 0.69, 0],
  [0.251, 0.22, 0.784, 0],
  [0.518, 0.518, 0.518, 0],
  [0.157, 0.408, 0.878, 0],
  [0.533, 0.753, 0.973, 0],
  [0.125, 0.094, 0.188, 0],
  [0.973, 0.941, 0.627, 0],
])

// The wizard, nine rows from the hat's point down, in three poses: two of a run, and a jump. A
// row is three numbers of seven bits, one after the other: which squares are drawn, and the two
// bits of their color (hat, skin, robe, boots).
const HERO = table([
  8, 0, 0, 28, 0, 0, 62, 0, 0, 28, 28, 4, 28, 28, 0, 62, 2, 60, 60, 0, 60, 60, 0, 60, 36, 36, 36,
  8, 0, 0, 28, 0, 0, 62, 0, 0, 28, 28, 4, 28, 28, 0, 62, 2, 60, 60, 0, 60, 60, 0, 60, 24, 24, 24,
  8, 0, 0, 28, 0, 0, 62, 0, 0, 28, 28, 4, 28, 28, 0, 127, 65, 62, 60, 0, 60, 60, 0, 60, 34, 34, 34,
], 'int')

// Ten digits, then S, T, A, R, and T, each three squares by five, a row to three bits.
const FONT = table([31599, 11415, 29671, 29647, 23497, 31183, 31215, 29257, 31727, 31695, 31183, 29842, 11245, 27565, 29842], 'int')

// Everything that holds still, a square to a texel. x: its color's number. y: what it is, for the
// picture: 1 the television's glass, 2 the power light, 3 and 4 the two red buttons, 5 the
// directional pad, 6 and 7 the two small buttons, 8 the window's glass.
const room = buffer({ size: [WIDE, ROWS], once: true, filter: 'nearest' }, p => {
  const px = size.y / ROWS
  const cols = min(floor(size.x / px), WIDE)
  const gx = p.cell.x
  const gy = p.cell.y
  // Across from the sidebar's edge, and across from the cabinet's left side.
  const side = floor(cols * 0.165)
  const xl = gx - side
  const stand = cols - STAND - GAP
  const lx = gx - stand
  let s = 1
  let z = 0
  const put = (on: boolean, to: number) => {
    s = on ? to : s
    z = on ? 0 : z
  }
  const tag = (on: boolean, to: number) => {
    z = on ? to : z
  }

  // Wallpaper: a stripe, then a small diamond, over and over.
  const wp = mod(gx, 18)
  put(wp < 5, 2)
  put(wp >= 5 && abs(wp - 11) + abs(mod(gy, 18) - 9) <= 2, 3)

  // The baseboard, and the carpet with its flecks.
  put(gy <= 88, 5)
  put(gy === 88, 6)
  put(gy === 84, 4)
  const fleck = hash(gx, gy)
  put(gy < 84, 10)
  put(gy < 84 && fleck > 0.93, 11)
  put(gy < 84 && fleck > 0.988, 12)
  put(gy < 84 && fleck < 0.05, 9)
  put(gy < 84 && gy >= 82, 9)

  // The controller's cord, lying in slow bends across the carpet to the cabinet.
  const cordY = 51 + floor(2.5 * sin((gx - side) * 0.09) + 0.5)
  put(gx >= side + 42 && gx <= stand + 46 && gy === cordY, 17)
  put(gx === side + 42 && gy >= 44 && gy <= cordY, 17)

  if (xl > -44 && xl < 100) {
    // The window: a wooden frame round the night, with the moon, a few stars, and far roofs.
    const wx = xl - 8
    const wy = gy - 152
    put(box(xl, gy, -1, 69, 238, 239), 24)
    put(box(xl, gy, -3, -2, 237, 240) || box(xl, gy, 70, 71, 237, 240), 24)
    put(box(wx, wy, 0, 52, 0, 82), 6)
    put(box(wx, wy, 0, 52, 82, 82) || box(wx, wy, 0, 0, 0, 82), 7)
    put(box(wx, wy, 52, 52, 0, 81) || box(wx, wy, 1, 52, 0, 0), 5)
    const isGlass = box(wx, wy, 3, 49, 3, 79)
    put(isGlass, 26)
    put(isGlass && (wy < 30 || (wy < 36 && mod(wx + wy, 2) < 1)), 27)
    put(isGlass && wy > 38 && hash(wx * 1.3 + 2, wy * 1.7) > 0.975, 28)
    const mx = wx - 36
    const my = wy - 61
    put(isGlass && mx * mx + my * my < 52 && (mx - 3) * (mx - 3) + (my - 2) * (my - 2) > 38, 28)
    const lot = floor((wx + 2) / 9)
    put(isGlass && wy < 8 + (hash(lot, 4.4) > 0.5 ? 6 : 1), 0)
    put(isGlass && wy === 6 && mod(wx + 2, 9) === 4 && hash(lot, 8.8) > 0.55, 24)
    tag(isGlass, 8)
    put(box(wx, wy, 25, 27, 3, 79) || box(wx, wy, 3, 49, 40, 42), 6)
    put(box(wx, wy, 25, 25, 3, 79) || box(wx, wy, 3, 49, 42, 42), 7)
    put(box(xl, gy, 4, 64, 148, 151), 6)
    put(box(xl, gy, 4, 64, 151, 151), 8)
    put(box(xl, gy, 4, 64, 148, 148), 5)
    // The curtains, drawn back to either side.
    const hem = 145 + (mod(xl, 4) < 2 ? 0 : 1)
    const isCurtain = box(xl, gy, 0, 11, hem, 237) || box(xl, gy, 57, 68, hem, 237)
    put(isCurtain, 25)
    put(isCurtain && mod(xl, 4) === 3, 33)
    put(isCurtain && gy >= 235, 33)

    // The beanbag: a round sack, lighter where it bulges and dark where it sits.
    const bx = xl - 2
    const by = gy - 70
    const girth = 34 * sqrt(max(1 - (by * by) / 676, 0)) * (by < -12 ? 1 + (by + 12) * 0.035 : 1)
    const isBag = by >= -20 && by <= 26 && abs(bx) <= girth
    put(box(bx, gy, -30, 30, 47, 49), 9)
    put(isBag, 21)
    put(isBag && ((bx - 9) * (bx - 9)) / 380 + ((by - 9) * (by - 9)) / 110 < 1, 22)
    put(isBag && (by < -12 || bx < 7 - girth), 23)
    put(isBag && by > -9 && abs(sqrt(((bx + 3) * (bx + 3)) / 600 + ((by - 1) * (by - 1)) / 330) - 1) < 0.055, 23)

    // A stack of three cartridges behind the controller, the top one showing its blank label.
    for (let k = 0; k < 3; k++) {
      const cx = xl - 48 - (k === 1 ? 2 : 0)
      const cy = gy - 50 - k * 5
      put(box(cx, cy, 0, 17, 0, 4), 14)
      put(box(cx, cy, 0, 17, 4, 4), 13)
      put(box(cx, cy, 1, 5, 1, 3) && mod(cx, 2) === 1, 15)
      put(box(cx, cy, 0, 17, 0, 0), 15)
    }
    put(box(xl, gy, 48, 65, 65, 68), 13)
    put(box(xl, gy, 55, 63, 66, 67), 20)
    put(box(xl, gy, 48, 54, 66, 67) && mod(xl, 2) === 1, 14)
    put(box(xl, gy, 47, 67, 48, 49), 9)

    // A bowl of popcorn beside them.
    const ox = xl - 81
    const rim = gy - 48
    put(box(ox, gy, -10, 11, 46, 47), 9)
    const isBowl = rim >= 0 && rim <= 7 && abs(ox) <= 5 + floor(rim * 0.9)
    put(isBowl, 20)
    put(isBowl && ox < -2 - rim * 0.5, 14)
    put(isBowl && (rim === 4 || rim === 5), 18)
    const heap = gy - 56
    put(heap >= 0 && heap <= 5 && abs(ox) <= 10 - floor(heap * 1.6) - (mod(ox + heap * 2, 3) < 1 ? 1 : 0), 20)
    put(heap >= 0 && heap <= 4 && abs(ox) <= 8 - floor(heap * 1.6) && hash(ox + 40, heap) > 0.6, 24)

    // The controller, face up on the carpet: a light gray shell, a black face, the directional
    // pad, gray bands, two small buttons, and two round red ones.
    const ux = xl - 12
    const uy = gy - 20
    put(box(ux, gy, 1, 61, 16, 17), 9)
    put(box(ux, gy, 0, 59, 18, 19), 15)
    put(box(ux, gy, 0, 59, 18, 18), 16)
    const isShell = box(ux, uy, 0, 59, 0, 23) && !((ux === 0 || ux === 59) && uy === 23)
    put(isShell, 13)
    put(isShell && (uy === 0 || ux === 59), 14)
    put(box(ux, uy, 2, 57, 3, 21), 17)
    put(box(ux, uy, 20, 39, 12, 13) || box(ux, uy, 20, 39, 15, 16) || box(ux, uy, 20, 39, 18, 19), 15)
    put(box(ux, uy, 20, 39, 4, 10), 14)
    put(box(ux, uy, 20, 39, 10, 10), 13)
    const isSelect = box(ux, uy, 22, 28, 6, 7)
    const isStart = box(ux, uy, 31, 37, 6, 7)
    put(isSelect || isStart, 0)
    tag(isSelect, 6)
    tag(isStart, 7)
    const isPadBed = box(ux, uy, 4, 17, 9, 14) || box(ux, uy, 8, 13, 5, 18)
    const isPad = box(ux, uy, 5, 16, 10, 13) || box(ux, uy, 9, 12, 6, 17)
    put(isPadBed, 16)
    put(isPad, 0)
    put(box(ux, uy, 10, 11, 11, 12), 17)
    tag(isPad, 5)
    for (let k = 0; k < 2; k++) {
      const rx = ux - 40 - k * 9
      const ry = uy - 6
      put(box(rx, ry, 0, 7, 0, 7), 13)
      const isButton = box(rx, ry, 1, 6, 1, 6) && !((rx === 1 || rx === 6) && (ry === 1 || ry === 6))
      put(isButton, 18)
      put(isButton && (ry === 1 || rx === 6) && rx + ry > 5, 19)
      put(isButton && rx === 2 && ry === 5, 31)
      tag(isButton, 4 - k)
    }
  }

  if (lx > -8 && lx < STAND + 6) {
    // Two cartridges on the carpet in front of the cabinet, labels up and blank.
    for (let k = 0; k < 2; k++) {
      const cx = lx - 8 - k * 21
      const cy = gy - 34 + k * 5
      put(box(cx, cy, 1, 18, -2, -1), 9)
      put(box(cx, cy, 0, 17, 0, 1), 15)
      put(box(cx, cy, 0, 17, 2, 12), 14)
      put(box(cx, cy, 2, 15, 3, 8), 20)
      put(box(cx, cy, 2, 15, 10, 11) && mod(cx, 2) === 0, 15)
      put(box(cx, cy, 0, 17, 12, 12), 13)
    }

    // The cabinet: two posts, a top seen a little from above, and one open shelf.
    put(box(lx, gy, -2, STAND + 1, 53, 55), 9)
    put(box(lx, gy, 2, 6, 56, 59) || box(lx, gy, 65, 69, 56, 59), 4)
    put(box(lx, gy, 0, 71, 60, 109), 5)
    put(box(lx, gy, 0, 3, 61, 109) || box(lx, gy, 68, 71, 61, 109) || box(lx, gy, 0, 71, 106, 109) || box(lx, gy, 0, 71, 61, 64), 6)
    put(box(lx, gy, 0, 71, 60, 60), 4)
    put(box(lx, gy, 1, 1, 61, 108), 7)
    put(box(lx, gy, 0, 71, 110, 113), 7)
    put(box(lx, gy, 0, 71, 109, 109), 8)
    put(box(lx, gy, 0, 71, 113, 113), 6)
    put(box(lx, gy, 4, 67, 65, 105), 4)
    put(box(lx, gy, 4, 67, 65, 67), 5)
    put(box(lx, gy, 4, 67, 103, 105), 0)

    // The console on the shelf: its front, with the door above and the darker band below, and
    // its top, with the dark stripe down the right side.
    const kx = lx - 9
    const ky = gy - 68
    put(box(kx, ky, 0, 53, 0, 17), 13)
    put(box(kx, ky, 40, 53, 9, 17), 17)
    put(box(kx, ky, 41, 52, 10, 16) && mod(ky, 2) < 1, 16)
    put(box(kx, ky, 1, 39, 9, 9), 15)
    put(box(kx, ky, 2, 38, 16, 16) || box(kx, ky, 2, 2, 10, 16) || box(kx, ky, 38, 38, 10, 16), 14)
    put(box(kx, ky, 0, 53, 0, 8), 15)
    put(box(kx, ky, 0, 53, 0, 0), 16)
    const isLight = box(kx, ky, 3, 4, 4, 5)
    put(isLight, 18)
    tag(isLight, 2)
    put(box(kx, ky, 7, 14, 3, 6) || box(kx, ky, 17, 24, 3, 6), 16)
    put(box(kx, ky, 7, 14, 6, 6) || box(kx, ky, 17, 24, 6, 6), 14)
    put(box(kx, ky, 33, 40, 2, 7) || box(kx, ky, 43, 50, 2, 7), 17)
    put(box(kx, ky, 34, 39, 3, 6) || box(kx, ky, 44, 49, 3, 6), 0)
    put(box(kx, ky, 0, 53, 18, 22), 13)
    put(box(kx, ky, 40, 53, 18, 22), 17)
    put(box(kx, ky, 41, 52, 19, 21) && mod(kx, 2) < 1, 16)
    put(box(kx, ky, 2, 38, 20, 20) || box(kx, ky, 0, 39, 22, 22), 14)
    // The plug in the first port, and the cord dropping to the carpet.
    put(box(kx, ky, 35, 38, 3, 6), 15)
    put(lx === 46 && gy >= 52 && gy <= 70, 17)

    // The television: a wooden box with the grain running across it, a strip of knobs and a
    // speaker under the screen, and a dark surround to the glass.
    const tx = lx - 2
    const ty = gy - 114
    put(box(tx, ty, 6, 12, 0, 1) || box(tx, ty, 55, 61, 0, 1), 17)
    const isBody = box(tx, ty, 0, 67, 2, 63) && !((tx === 0 || tx === 67) && (ty === 2 || ty === 63))
    put(isBody, 6)
    put(isBody && mod(ty + floor(2.2 * sin(tx * 0.21 + ty * 0.07)), 5) < 1, 5)
    put(isBody && (ty === 63 || tx === 0), 7)
    put(isBody && ty === 62 && tx > 0 && tx < 67, 8)
    put(isBody && (ty === 2 || tx === 67), 4)
    put(box(tx, ty, 3, 64, 4, 12), 17)
    for (let k = 0; k < 2; k++) {
      const qx = tx - 9.5 - k * 10
      const qy = ty - 8
      put(qx * qx + qy * qy < 10, 15)
      put(qx * qx + qy * qy < 10 && qy - qx > 2, 13)
      put(abs(qx - 0.5) < 0.6 && qy >= 0 && qy <= 2, 0)
    }
    put(box(tx, ty, 28, 48, 5, 11) && mod(ty, 2) < 1, 16)
    put((box(tx, ty, 53, 54, 7, 9) || box(tx, ty, 57, 58, 7, 9) || box(tx, ty, 61, 62, 7, 9)), 15)
    put(box(tx, ty, 2, 65, 14, 62), 17)
    put(box(tx, ty, 3, 64, 15, 61), 0)
    const sx = tx - 4
    const sy = ty - 16
    const isScreen = box(sx, sy, 0, 59, 0, 44) && !((sx < 2 || sx > 57) && (sy < 1 || sy > 43)) && !((sx < 1 || sx > 58) && (sy < 2 || sy > 42))
    put(isScreen, 32)
    tag(isScreen, 1)
    // The antenna: a foot, and two rods with a bead at each tip.
    put(box(tx, ty, 31, 36, 64, 65), 17)
    const rod = ty - 66
    put(rod >= 0 && rod <= 30 && (abs(tx - (33 - rod * 0.55)) < 0.6 || abs(tx - (34 + rod * 0.55)) < 0.6), 15)
    put(rod >= 30 && rod <= 31 && (abs(tx - 16.5) < 1.1 || abs(tx - 50.5) < 1.1), 13)

    // A shelf on the wall with five cartridges standing on it and a small cup.
    put(box(lx, gy, 6, 66, 228, 230), 6)
    put(box(lx, gy, 6, 66, 230, 230), 7)
    put(box(lx, gy, 12, 13, 223, 227) || box(lx, gy, 59, 60, 223, 227), 4)
    const cq = lx - 10
    const ck = floor(cq / 8)
    const ca = cq - ck * 8
    const isCart = ck >= 0 && ck < 5 && ca < 7 && gy >= 231 && gy <= 244
    put(isCart, 14)
    put(isCart && ca === 0, 13)
    put(isCart && ca === 6, 15)
    put(isCart && ca >= 2 && ca <= 4 && gy >= 234 && gy <= 241, 13)
    put(isCart && gy === 244, 13)
    const cupX = abs(lx - 58)
    put(box(lx, gy, 55, 61, 231, 232) || (cupX <= 1 && gy >= 233 && gy <= 235) || (gy >= 236 && gy <= 242 && cupX <= 2 + floor((gy - 236) / 3)), 24)
    put(gy >= 238 && gy <= 241 && cupX === 5, 24)
    put(gy >= 237 && gy <= 241 && lx === 57, 20)
  }
  return vec4(s / 63, z / 15, 0, 1)
})

// What the theme remembers, in three texels.
// 0: when the last reset began (x), when a person last pressed (z), and a mark that the buffer
//    has begun (w).
// 1: where the pointer is (x and y, as parts of the window), what it is over, by the room's
//    numbers (z), and when the wizard last hopped for it (w).
// 2: how bright the screen's light on the room is (x), how gray rather than blue (y), and
//    whether the pointer was somewhere that makes the wizard hop (z).
const state: Buffer = buffer({ size: [3, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const was = state.at(vec2(0, 0))
  const hover = state.at(vec2(1, 0))
  const light = state.at(vec2(2, 0))
  const isNew = first || was.w < 0.5
  const px = size.y / ROWS
  const cols = min(floor(size.x / px), WIDE)
  const stand = cols - STAND - GAP
  let pressed = 0
  let there = 0
  let overX = hover.x
  let overY = hover.y
  let moved = 0
  for (const finger of pointers) {
    const isPress = finger.down > 0.5 && finger.age < 0.1
    const isOver = finger.down < 0.5 && finger.gone < 0.001
    pressed = isPress ? 1 : pressed
    overX = isOver ? finger.at.x / size.x : overX
    overY = isOver ? finger.at.y / size.y : overY
    there = isOver ? 1 : there
    moved = isOver && abs(finger.at.x - finger.was.x) + abs(finger.at.y - finger.was.y) > 0.5 ? 1 : moved
  }
  // A press starts the ritual, unless one is running. So does the clock, now and then, if nobody
  // has pressed for a while.
  const since = time - was.x
  const isBusy = !isNew && since < RITUAL
  const beat = mod(time, STORY)
  const isStory = beat >= 22.5 && beat < 23.5 && time - was.z > 20
  const isReset = !isNew && !isBusy && (pressed > 0.5 || isStory)
  const began = isNew ? -99 : isReset ? time : was.x
  const pressAt = isNew ? -99 : pressed > 0.5 ? time : was.z
  // What the pointer is over, and whether that should make the wizard hop.
  const fx = floor((overX * size.x) / px)
  const fy = floor((overY * size.y) / px)
  const under = floor(room.at(vec2(fx, fy)).y * 15 + 0.5)
  const hot = there > 0.5 ? under : 0
  const isNear = there > 0.5 && abs(fx - stand - 36) < 44 && abs(fy - 148) < 46
  const isAsking = isNear || (hot > 2.5 && hot < 4.5)
  const hopAt = isNew ? -99 : isAsking && (moved > 0.5 || light.z < 0.5) && time - hover.w > 0.9 ? time : hover.w
  // The light the screen throws follows what it shows, gently.
  const phase = phaseOf(time - began)
  const bright = phase < 0.5 ? 0.9 + 0.05 * sin(time * 0.9) : phase < 2.5 ? 0.7 : phase < 3.5 ? 0.8 : phase < 4.5 ? 0.06 : 0.22
  const gray = phase < 0.5 ? 0 : phase < 2.5 ? 0.6 : 1
  const ease = 1 - exp(-dt * 7)
  const level = isNew ? bright : light.x + (bright - light.x) * ease
  const tone = isNew ? gray : light.y + (gray - light.y) * ease
  const k = p.cell.x
  return vec4(k < 0.5 ? began : k < 1.5 ? overX : level, k < 0.5 ? 0 : k < 1.5 ? overY : tone, k < 0.5 ? pressAt : k < 1.5 ? hot : isAsking ? 1 : 0, k < 0.5 ? 1 : k < 1.5 ? hopAt : 1)
})

// The game, one texel to a square: just the number of its color.
const play = buffer({ size: [GW, GH], filter: 'nearest' }, p => {
  const was = state.at(vec2(0, 0))
  const hover = state.at(vec2(1, 0))
  const x = p.cell.x
  const y = p.cell.y
  const since = time - was.x
  const phase = phaseOf(since)
  // The game's own clock starts again after every reset.
  const tg = was.x < -50 ? time : max(since - RITUAL, 0)
  let c = 1
  const put = (on: boolean, to: number) => {
    c = on ? to : c
  }

  if (phase < 0.5) {
    const cam = floor(tg * SPEED)
    // A pale sun, clouds, and two rows of hills, each going by at its own pace.
    put((x - 26) * (x - 26) + (y - 34) * (y - 34) < 18, 19)
    const kx = x + floor(cam * 0.15) + 9
    const kc = floor(kx / 34)
    const ka = kx - kc * 34
    const kh = hash(kc, 3.1)
    const ky = y - 30 - floor(kh * 5)
    const isCloud = kh > 0.25 && ((ka >= 5 && ka <= 20 && ky >= 0 && ky <= 2) || (ka >= 8 && ka <= 17 && ky >= 3 && ky <= 4) || (ka >= 11 && ka <= 14 && ky === 5))
    put(isCloud, 2)
    put(isCloud && ky === 0, 3)
    const fx = x + floor(cam * 0.3)
    const fc = floor(fx / 46)
    const ff = ((fx - fc * 46) / 46) * 2 - 1
    put(y < 9 + (10 + 9 * hash(fc, 5.7)) * (1 - ff * ff), 4)
    const nx = x + floor(cam * 0.6) + 13
    const nc = floor(nx / 31)
    const nf = ((nx - nc * 31) / 31) * 2 - 1
    put(y < 9 + (4 + 6 * hash(nc, 9.3)) * (1 - nf * nf), 5)

    // The land: grass over dirt, and in the middle of every stretch a gap with water in it.
    const wx = x + cam
    const stretch = floor(wx / STRETCH)
    const local = wx - stretch * STRETCH
    const half = 2 + floor(hash(stretch, 3.3) * 3)
    const isGap = stretch >= 1 && abs(local - 22) <= half
    put(y <= 8 && !isGap, 8)
    put(y <= 6 && !isGap && hash(floor(wx / 2), y) > 0.8, 9)
    put(y <= 8 && !isGap && stretch >= 1 && abs(local - 22) === half + 1, 9)
    put(y === 7 && !isGap, mod(wx, 4) < 2 ? 7 : 6)
    put(y === 8 && !isGap, 6)
    put(isGap && y <= 2, 16)
    put(isGap && y === 2 && mod(wx + floor(tg * 3), 4) < 1, 17)

    // The stars: one over the grass and one over the water, until the wizard has been by.
    const heroX = cam + HERO_X + 3
    const lowAt = stretch * STRETCH + 10
    const highAt = stretch * STRETCH + 22
    const bob = floor(sin(tg * 3 + stretch) * 1.2 + 0.5)
    const isLow = stretch >= 1 && lowAt > heroX - 1 && isStar(wx - lowAt, y - 13 - bob)
    const isHigh = stretch >= 1 && highAt > heroX - 1 && isStar(wx - highAt, y - 21)
    put(isLow || isHigh, 10)
    put((isLow && wx === lowAt && y === 13 + bob) || (isHigh && wx === highAt && y === 21), mod(floor(tg * 3) + stretch, 2) < 1 ? 11 : 2)

    // The wizard: in the air over the water, or when a pointer asks, and running the rest of the
    // time.
    const hs = floor(heroX / STRETCH)
    const d = heroX - hs * STRETCH - 22
    const jump = hs >= 1 && abs(d) < 10 ? floor(10 * (1 - (d * d) / 100) + 0.5) : 0
    const hopT = time - hover.w
    const hop = hopT >= 0 && hopT < 0.5 ? floor(7 * (1 - (hopT / 0.25 - 1) * (hopT / 0.25 - 1)) + 0.5) : 0
    const up = max(jump, hop)
    const u = x - HERO_X
    const v = 9 + up + 8 - y
    if (u >= 0 && u < 7 && v >= 0 && v < 9) {
      const pose = up > 0 ? 2 : mod(floor(tg * 7), 2)
      const row = (pose * 9 + v) * 3
      const at = int(6 - u)
      const on = (HERO.at(row) >> at) & 1
      const low = (HERO.at(row + 1) >> at) & 1
      const high = (HERO.at(row + 2) >> at) & 1
      put(on === 1, low === 1 ? (high === 1 ? 18 : 13) : high === 1 ? 14 : 12)
    }

    // Three hearts, and the stars so far.
    const hx = x - 3
    const hk = floor(hx / 4)
    const ha = hx - hk * 4
    const hy = y - 39
    put(hk >= 0 && hk < 3 && ha < 3 && hy >= 0 && hy < 3 && !(hy === 2 && ha === 1) && !(hy === 0 && ha !== 1), 3)
    const count = hs >= 1 ? 2 * (hs - 1) + (d >= -12 ? 1 : 0) + (d >= 0 ? 1 : 0) : 0
    const score = mod(count * 10, 1000)
    const sx = x - 46
    const place = floor(sx / 4)
    const col = sx - place * 4
    const sy = 42 - y
    if (place >= 0 && place < 3 && col < 3 && sy >= 0 && sy < 5) {
      const unit = place < 1 ? 100 : place < 2 ? 10 : 1
      const digit = floor(fract(score / unit / 10) * 10 + 0.001)
      const bits = FONT.at(digit)
      put(((bits >> int(14 - sy * 3 - col)) & 1) === 1, 2)
    }
    put(isStar(x - 41, y - 40), 10)
  }

  if (phase > 0.5 && phase < 2.5) {
    // Garbled blocks: flat ones, striped ones, checkered ones, and scraps.
    const pattern = phase < 1.5 ? 1 : 2
    const bx = floor(x / 6)
    const by = floor(y / 5)
    const kind = hash(bx + pattern * 17.3, by + pattern * 5.1)
    const pick = hash(bx * 3.7 + pattern, by * 1.9 + 11.3)
    const one = 1 + floor(pick * 13.99)
    const two = 1 + floor(fract(pick * 7.77) * 13.99)
    const ix = x - bx * 6
    const iy = y - by * 5
    c = kind < 0.3 ? one : kind < 0.55 ? (mod(ix, 2) < 1 ? one : two) : kind < 0.75 ? (mod(ix + iy, 2) < 1 ? one : 0) : kind < 0.9 ? (hash(ix + bx, iy + by * 7) > 0.5 ? two : 0) : 15
  }
  if (phase > 2.5 && phase < 3.5) c = 15
  if (phase > 3.5 && phase < 4.5) c = 0
  if (phase > 4.5) {
    // The start card: the word between two stars, on black.
    c = 0
    const lx = x - 21
    const lk = floor(lx / 4)
    const lc = lx - lk * 4
    const ly = 25 - y
    if (lk >= 0 && lk < 5 && lc < 3 && ly >= 0 && ly < 5) {
      const bits = FONT.at(10 + lk)
      put(((bits >> int(14 - ly * 3 - lc)) & 1) === 1, 2)
    }
    put(isStar(x - 14, y - 23) || isStar(x - 45, y - 23), 10)
    put(y === 15 && x >= 18 && x <= 41 && mod(x, 2) < 1, 5)
  }
  return vec4(c / 31, 0, 0, 1)
})

const den = picture(p => {
  const px = size.y / ROWS
  const cols = min(floor(size.x / px), WIDE)
  const side = floor(cols * 0.165)
  const stand = cols - STAND - GAP
  const cx = min(floor(p.point.x / px), WIDE - 1)
  const cy = min(floor(p.point.y / px), ROWS - 1)
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const here = room.at(vec2(cx, cy))
  const what = floor(here.y * 15 + 0.5)
  const ink = PAL.at(floor(here.x * 63 + 0.5))
  const was = state.at(vec2(0, 0))
  const hover = state.at(vec2(1, 0))
  const light = state.at(vec2(2, 0))
  const phase = phaseOf(time - was.x)

  // The light on this square: the room's own dimness, the screen's glow in a few plain steps with
  // a checker between them, and the moon through the window on the carpet.
  const dx = cx + 0.5 - (stand + 36)
  const dy = cy + 0.5 - 152
  const reach = 1 / (1 + (dx * dx + dy * dy) / 2600)
  const isOdd = mod(cx + cy, 2) < 1
  const checker = mod(cx, 2) < 1 ? (mod(cy, 2) < 1 ? 0.125 : 0.625) : mod(cy, 2) < 1 ? 0.875 : 0.375
  const glow = floor(light.x * reach * 8 + checker) / 8
  const lean = cx - side - (84 - cy) * 0.22
  const isMoonlit = cy < 84 && lean > -5 && lean < 63 && (isOdd || (lean > -2 && lean < 60))
  const moon = isMoonlit ? 0.24 : 0
  const lr = 0.6 + glow * mix(0.42, 0.78, light.y) + moon * 0.8
  const lg = 0.6 + glow * mix(0.76, 0.78, light.y) + moon * 0.9
  const lb = 0.66 + glow * mix(1, 0.84, light.y) + moon * 1.2
  let r = ink.x * lr
  let g = ink.y * lg
  let b = ink.z * lb

  // The window's glass and what is in it keep their own light, and the stars twinkle slowly.
  if (what > 7.5) {
    const isStarlet = ink.z > 0.95 && (abs(cx - side - 44) > 9 || abs(cy - 213) > 9)
    const twinkle = isStarlet ? 0.72 + 0.28 * sin(time * 1.3 + cx * 7.1 + cy * 3.7) : 1
    r = ink.x * twinkle
    g = ink.y * twinkle
    b = ink.z * twinkle
  }

  // A button under the pointer lights up.
  if (cx >= side + 12 && cx <= side + 72 && cy >= 20 && cy <= 44) {
    const isHot = what > 2.5 && what < 7.5 && abs(what - hover.z) < 0.5
    const isRed = what < 4.5
    r = isHot ? (isRed ? 1 : 0.62) : r
    g = isHot ? (isRed ? 0.5 : 0.66) : g
    b = isHot ? (isRed ? 0.36 : 0.78) : b
  }

  // The television's glass: the game's squares, the dark lines of the tube between their rows, a
  // little less light at the edges, and a faint streak of the room on the glass.
  const sx = cx - (stand + SCREEN_X)
  const sy = cy - SCREEN_Y
  if (sx >= 0 && sx < GW && sy >= 0 && sy < GH) {
    const tile = GPAL.at(floor(play.at(vec2(sx, sy)).x * 31 + 0.5))
    const line = fract(p.point.y / px) < 0.3 ? 0.66 : 1
    const seam = fract(p.point.x / px) < 0.12 ? 0.9 : 1
    const ex = (sx - 29.5) / 30
    const ey = (sy - 22) / 22.5
    const bulge = 1.06 - 0.26 * (ex * ex * ex * ex + ey * ey * ey * ey)
    const streak = sy > 24 && abs(sx - sy * 0.8 + 16) < 2.5 ? 0.045 : 0
    const isTube = what > 0.5 && what < 1.5
    r = isTube ? tile.x * line * seam * bulge + streak : r
    g = isTube ? tile.y * line * seam * bulge + streak : g
    b = isTube ? tile.z * line * seam * bulge + streak : b
  }

  // The power light, and the red it lays on the console round it. It goes out with the screen.
  const isOn = phase < 3.5 || phase > 4.5
  const px2 = cx + 0.5 - (stand + 13)
  const py2 = cy + 0.5 - 73
  if (abs(px2) < 9 && abs(py2) < 9) {
    const isLamp = what > 1.5 && what < 2.5
    const halo = isOn ? 0.5 * exp(-(px2 * px2 + py2 * py2) / 5) : 0
    r = isLamp ? (isOn ? 1 : 0.3) : r + halo
    g = isLamp ? (isOn ? 0.3 : 0.06) : g + halo * 0.12
    b = isLamp ? (isOn ? 0.2 : 0.05) : b + halo * 0.08
  }

  // The second of the console's two buttons goes in for a moment as the ritual starts.
  if (cx >= stand + 26 && cx <= stand + 33 && cy >= 71 && cy <= 74) {
    const push = time - was.x < 0.4 ? 0.5 : 1
    r = r * push
    g = g * push
    b = b * push
  }

  // A soft bloom off the glass, on top of the squares.
  const bx = (p.point.x / px - (stand + SCREEN_X + 30)) / 30
  const by = (p.point.y / px - (SCREEN_Y + 22.5)) / 22.5
  const far = max(abs(bx), abs(by))
  const bloom = 0.1 * light.x * smoothstep(2.1, 1, far) * smoothstep(0.9, 1.05, far)
  r = r + bloom * mix(0.5, 0.8, light.y)
  g = g + bloom * 0.8
  b = b + bloom * mix(1, 0.85, light.y)

  // Calm behind the chat and under the sidebar, and a little dark in the corners.
  const quiet = smoothstep(0.26, 0.41, u) * smoothstep(0.865, 0.8, u)
  const calm = (1 - 0.74 * quiet) * (1 - 0.5 * smoothstep(0.2, 0.14, u))
  const fx = u - 0.5
  const fy = v - 0.5
  const frame = calm * (1 - 0.3 * (fx * fx + fy * fy))
  return vec4(clamp(r * frame, 0, 1), clamp(g * frame, 0, 1), clamp((b + 0.02 * quiet) * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [room, state, play, den] })
