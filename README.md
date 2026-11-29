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
- `public/og.png` and `public/apple-touch-icon.png` come from `node scripts/make-og.mjs`.
