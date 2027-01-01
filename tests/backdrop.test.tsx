import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'press-start-live',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'press-start-live', plugin: 'press-start-live', glass: { blur: 0, tint: '#0b0914', opacity: 0.36 } },
} as const

test('the backdrop draws its scene on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })

    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
