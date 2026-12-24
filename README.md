# Lumvar website

Docs and downloads for [Lumvar](https://lumvar.veermickey.com), a programming language for LLM agents whose compiler rejects prompt-injection flows and proves KV-cache memory, cost, and numeric accuracy.

Built with [Astro Starlight](https://starlight.astro.build) and deployed on Vercel. Release binaries for macOS, Windows, and Linux are published to this repository's [Releases](https://github.com/veermshah/veer-site/releases).

```sh
npm install
npm run dev      # local preview
npm run build    # static site in dist/
```

Pages under `src/content/docs/cookbook/` and `src/content/docs/errors/` are generated from the toolchain.

The landing pages (`/`, `/agents/`, `/why/`) are Astro pages in `src/pages/` with their own layout (`src/layouts/Site.astro`); the docs are Starlight, restyled in `src/styles/custom.css` to match.

- `src/snippets/*.lum` are the programs shown on the landing pages, and `src/snippets/out/` holds their real compiler output. Regenerate with `LUMVAR=/path/to/lumvar scripts/snippet-outputs.sh`.
- The look comes from the Lumvar film, and has three rules. Red is ink a stranger wrote (untrusted data) and nothing else is red. Black is print: the program and the compiler. Glass is a rule the compiler proves, and ink cannot pass it.
- `src/scripts/ink.ts` is the live ink behind the landing pages, a small WebGL2 fluid simulation the pointer stirs. Elements marked `data-glass` are solid to it. `src/scripts/depth.ts` does the parallax and `src/scripts/story.ts` plays the ink films on the home page. All three are off with reduced motion, and the page reads the same without JavaScript.
- `public/ink/` holds the ink films and glass pictures, rendered from the film's own simulation. The code printed over them is checked against the real `.lum` files at build time (`src/lib/sheet.ts`).
- `node scripts/make-brand.mjs` draws the logo, favicon and touch icon. `node scripts/make-og.mjs` draws `public/og.png` and `brand/readme-header.png` (the header of the compiler's README).
