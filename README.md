# Press Start Live

A live theme for the Claude Code desktop app: a 1980s living room at night in 8-bit pixel art, with a game console under a wood-grain television and a small game playing on the screen.

![A pixel-art living room at night: a wood-grain television showing a small platform game with a wizard, hills, stars, and a score, a gray game console on the shelf below it, and at the left a gray two-button controller on a purple carpet beside a teal beanbag, a stack of cartridges, and a bowl of popcorn](assets/preview.gif)

> **Unofficial fan theme.** This is fan art after the Nintendo Entertainment System. It is not made by, endorsed by, or affiliated with Nintendo, and nothing of theirs is in it: no name, no logo, no lettering, and no characters, tiles, or levels from any real game. The console, the controller, and the little game on the screen are all drawn from scratch.

## What it does

- **The television.** A wood-grain set glows on a low cabinet with its antenna up, and its light lies blue on the room.
- **The console.** On the shelf under it: a light gray box with a darker stripe, a hinged door, two ports, a red power light, and two buttons.
- **The controller.** On the carpet, with its cord running off to the console: a plus-shaped pad, two small buttons, and two round red ones. Beside it are a beanbag, a stack of blank gray cartridges, and a bowl of popcorn.
- **The game.** A small side-scrolling game of our own plays itself: a wizard in a pointed hat runs over grass, jumps the water, and picks up stars while the counter adds up.
- **Your pointer.** Move it near the television or onto a red button and the wizard hops. Any button under the pointer lights up.
- **Press for the old ritual.** The picture breaks into garbled blocks, the screen blinks gray with the power light, and the game starts over. Now and then it does that without you.
- **Sound** is off until you turn it on: soft chip notes and the hum of the set.
- **Where things sit.** The scene is dimmed behind your chat and behind the sidebar, so text stays easy to read.

Use dark mode.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install press-start-live --marketplace claudefoliothemes/press-start-live
```

From a shell:

```
claude plugin install press-start-live --marketplace claudefoliothemes/press-start-live
```

In the desktop app, click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `claudefoliothemes/press-start-live`, then **Add plugin**. Restart the app if the theme does not show straight away.

To remove it:

```
claude plugin uninstall press-start-live
```

## What is in it

| File | What it does |
| --- | --- |
| `hooks/shader.ts` | The whole moving scene, drawn by your graphics card |
| `hooks/scene.js` | A simpler picture of it, for machines where shaders do not play |
| `hooks/register.tsx` | Sets the colors, the backdrop, and the sound |
| `hooks/make-colors.js` | Builds the full color set from a few base colors |

The theme runs no commands and makes no network calls.

## More themes

This one stands on its own. The ClaudeFolio collection of original themes is at [claudefolio.com/themes](https://claudefolio.com/themes).

## License

The code is MIT licensed. The license covers the code and the drawing; it grants nothing in the console, its name, or its brands, which belong to their owners.
