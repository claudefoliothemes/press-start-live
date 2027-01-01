import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'press-start-live'

const { theme, problems } = makeColors({
  label: 'Press Start Live',
  only: 'dark',
  roles: { accent: '#f0503c', danger: '#ff7d8a', success: '#5fd3a0', warning: '#f2c84a', pro: '#a99cff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0b0914',
        'surface-1': '#110e1d',
        'surface-2': '#171327',
        'surface-3': '#1f1a33',
        'text-primary': '#f4f1f8',
        'text-secondary': '#d2cce0',
        'text-muted': '#9d95b3',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0b0914', opacity: 0.36 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.25, layers: [{ wave: 'sine', drone: true, notes: ['B1'], gain: 0.035, tremolo: { hz: 0.07, depth: 0.4 } }, { wave: 'pink', drone: true, gain: 0.025, filter: { type: 'highpass', hz: 5200 } }, { wave: 'square', notes: ['C5', 'E5', 'G5', 'C6', 'A5', 'G5', 'E5', 'D5'], scatter: 0.08, attack: 0.004, release: 0.14, gain: 0.018, filter: { type: 'lowpass', hz: 1900 } }, { wave: 'triangle', notes: ['C3', 'G3', 'A2', 'F3'], scatter: 0.045, attack: 0.006, release: 0.3, gain: 0.045 }] }, cues: { click: { reverb: 0.2, layers: [{ wave: 'square', notes: ['C4', 'C5'], step: 0.05, attack: 0.002, release: 0.08, gain: 0.1, filter: { type: 'lowpass', hz: 1600 } }, { wave: 'pink', attack: 0.001, release: 0.12, gain: 0.08, filter: { type: 'bandpass', hz: 2400, to: 600 } }] }, send: { reverb: 0.2, layers: [{ wave: 'square', notes: ['E5', 'B5'], step: 0.07, attack: 0.002, release: 0.1, gain: 0.09, filter: { type: 'lowpass', hz: 2200 } }] }, done: { reverb: 0.3, layers: [{ wave: 'square', notes: ['C5', 'E5', 'G5', 'C6'], step: 0.09, attack: 0.002, release: 0.22, gain: 0.09, filter: { type: 'lowpass', hz: 2200 } }] }, ask: { reverb: 0.25, layers: [{ wave: 'square', notes: ['G5', 'E5'], step: 0.14, attack: 0.002, release: 0.2, gain: 0.09, filter: { type: 'lowpass', hz: 2000 } }] }, error: { reverb: 0.2, layers: [{ wave: 'square', notes: ['E3', 'C3'], step: 0.12, attack: 0.004, release: 0.25, gain: 0.12, filter: { type: 'lowpass', hz: 900 } }] } } }
// Set once a Claude Code from before theme sound has refused it.
let isSoundRefused = false

// The theme stands for the session; re-send it when a client attaches so one that joined late gets it.
async function applyLook($: EngineInterface): Promise<void> {
  let set: Awaited<ReturnType<EngineInterface['theme']['set']>> | undefined
  if (!isSoundRefused) {
    try {
      set = await $.theme.set({ ...LOOK, sound: SOUND } as ThemeSetArgs)
    } catch {
      isSoundRefused = true
    }
  }
  set ??= await $.theme.set(LOOK)

  $.ui.status(set.isDrawn ? undefined : set.reason)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    await applyLook($)

    return next(e)
  })

  on('session.attach', async ($, e, next) => {
    const result = await next(e)

    await applyLook($)

    return result
  })

  // Drawn once, as a plain image (cheaper than isInteractive's frame); the scene's own CSS moves it.
  // Never redraw it on a timer: each redraw blanks the backdrop and slows the app.
  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.plugin !== $.plugin.name || e.props.scene !== SCENE_NAME) {
      return next(e)
    }
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)
    const still = <Svg source={SCENE} alt="A pixel-art living room at night: at the right a wood-grain television on a cabinet showing a small platform game with a wizard, hills, stars, and a score, with a gray game console on the shelf below it and two cartridges on the carpet, and at the left a gray two-button controller with a plus-shaped pad and two red buttons on a purple carpet beside a teal beanbag, a stack of cartridges, and a bowl of popcorn under a window with a crescent moon" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
