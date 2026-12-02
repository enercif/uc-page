# UC Page

A minimal ASCII "Under Construction" page with a game built in. A bot plays the game in the background, the headline is made out of the game itself, and visitors can jump in and play while they wait. Works on desktop (keyboard) and mobile (touch), light and dark mode.

**Free to use.** Fork it, set a few values in `.env`, build, and drop the output on any static host. No server, no database, no tracking.

## Games

### Current games

| Game     | Desc                                                                                                                                                      |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tetris` | The headline is built from tetrominoes that scatter around the cursor, bots stack pieces in the background. Keyboard on desktop, tap/drag/swipe on mobile |

### Planned games

| Game       | Desc                                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------------------ |
| `stacker`  | A crane drops blocks, tap to place them, overhangs break off. The headline gets lowered into place by cranes |
| `mines`    | The headline is hidden under tiles and revealed while clearing the field                                     |
| `snake`    | Snakes eat cells out of the headline, little bots put them back                                              |
| `invaders` | The headline breaks up into a marching formation that you shoot cell by cell                                 |

Enable games with `GAMES` (see below). Once there is more than one game, one of the enabled games is picked at random on each visit.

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
| `GAMES`       | `tetris`                                              | Enabled games, comma separated. Unknown names fail the build                                                |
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

Built with SvelteKit (static adapter), Svelte 5 and Tailwind CSS 4.
