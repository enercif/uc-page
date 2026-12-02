# UC Page

A minimal ASCII "Under Construction" page with a game built in. A bot plays the game in the background, the headline is made out of the game itself, and visitors can jump in and play while they wait. Works on desktop (keyboard) and mobile (touch), light and dark mode.

**Free to use.** Fork it, set a few values in `.env`, build, and drop the output on any static host. No server, no database, no tracking.

## Games

### Current games

| Game       | Desc                                                                                                                                                                                                                                  |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tetris`   | The headline is built from tetrominoes that scatter around the cursor, bots stack pieces in the background. Keyboard on desktop, tap/drag/swipe on mobile                                                                             |
| `stacker`  | A crane swings blocks over a tower, drop them in line, overhangs break off. The headline gets lowered into place beam by beam and swings away from the cursor, cranes build towers in the background. Space on desktop, tap on mobile |
| `snake`    | The headline is made of food, a snake eats its way through it and follows the cursor, bites grow back. Bot snakes graze in the background. Arrows/WASD on desktop, swipe on mobile                                                    |
| `invaders` | The headline marches as a formation, a cannon below shoots it cell by cell and follows the cursor, hits grow back. Bot cannons clear formations in the background. Arrows + space on desktop, drag and hold on mobile                 |

### Planned games

| Game    | Desc                                                                     |
| ------- | ------------------------------------------------------------------------ |
| `mines` | The headline is hidden under tiles and revealed while clearing the field |

Enable games with `GAMES` (see below). `/` picks one of them at random on each visit, `/tetris`, `/stacker`, … always show that game.

## Quick start

Requires Node ≥ 26 and pnpm ≥ 12.

```sh
pnpm install
cp .env.example .env   # adjust values, all optional
pnpm dev               # http://localhost:5173
```

## Configuration

Everything is set through `.env` (see [`.env.example`](.env.example)). The values are baked in at build time, so set them **before** `pnpm build`.

| Variable      | Default                                               | Description                                                                                                 |
| ------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `HEAD_TITLE`  | `Under Construction`                                  | Page title (`<title>`, `og:title`)                                                                          |
| `HEAD_DESC`   | `A new website is being built here. Check back soon.` | Meta and `og:` description                                                                                  |
| `HEAD_TAGS`   | –                                                     | Meta keywords, comma separated                                                                              |
| `AUTHOR_NAME` | `@enercif`                                            | Shown as "built by …"                                                                                       |
| `AUTHOR_URL`  | –                                                     | Link for the author name. No link if empty                                                                  |
| `GAMES`       | all games                                             | Enabled games, comma separated. Unknown names fail the build                                                |
| `FAVICON`     | bundled icon                                          | Path of a file in `static/` (e.g. `/favicon.png`) or a full URL. A path that does not exist fails the build |

## Hosting

```sh
pnpm build   # static site in build/
pnpm preview # check it locally
```

Upload the `build/` folder to any static host: Netlify, Vercel, Cloudflare Pages, GitHub Pages or a plain nginx/Apache. The page expects to be served from the root of a domain or subdomain (e.g. `soon.example.com`). Serving it from a sub-path needs [`paths.base`](https://svelte.dev/docs/kit/configuration#paths).

## Development

```sh
pnpm check   # type check
pnpm lint    # prettier + eslint
pnpm format  # prettier --write
```

Each game lives in `src/lib/<game>/`: `engine.svelte.ts` (game logic), `Background.svelte` (autoplay), `Headline.svelte` (its take on the headline) and `Play.svelte` (field and controls inside the shared `PlayScreen.svelte`). To add one, register it in `src/lib/games.ts` and add its name to `AVAILABLE_GAMES` in `src/env.ts`.

Built with SvelteKit (static adapter), Svelte 5 and Tailwind CSS 4.
