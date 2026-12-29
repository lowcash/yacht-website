# Project Architecture

## Overview

A Vite single-page site for Pink Lady. One idea carries it: a sea chart. A single aerial picture lies under the whole page and one yacht sails down it as the visitor scrolls. White frames with a chart scale hold the bar, the films and the portrait.

## Project structure

```
src/
├── content.ts        # every text, contact and SEO value; the only file to edit when information changes
├── App.tsx           # the page: bar, map, yacht, chapters, contact
├── index.css         # all styles
├── lib/constants.ts  # derived from content.ts: links, chapters, JSON-LD, head of index.html, manifest
├── voyage/
│   ├── chart.ts      # the two maps and the course on them
│   ├── ship.ts       # how the yacht steers: place, heading, speed, turns
│   ├── water.ts      # WebGL layer: light on the water and the wake
│   ├── voyage.ts     # ties scroll, ship and water to the page
│   ├── chapters.ts   # chapter links and the mark in the bar
│   ├── films.ts      # loads films shortly before they are seen, plays only the one in view
│   └── media.ts      # phone width and reduced motion
├── prerender/        # the tree rendered at build time
└── main.tsx          # hydrates the prerendered page
```

## Changing information

Edit `src/content.ts`. The page, `index.html` (title, description, sharing data, JSON-LD) and `manifest.webmanifest` follow at the next build: `vite.config.ts` fills the `{{name}}` places in `index.html`. Pictures that hold information and must be replaced by hand: the QR codes `public/img/yacht/qr-*.png` and `public/og-image.png`. `public/sitemap.xml` and `public/robots.txt` hold the domain.

## Key rules

- **Unit**: `--u` is 1% of the page width. The map, the words and the course all use it, so they stay in place relative to each other at any width. Phones (up to 700 px) have their own map, course and section heights.
- **Layers**: map and films 0, yacht 2, words 3, bar 20. The yacht has her own lane and never passes over a film, a word or a button; no ancestor of a film or of the main button may create a stacking context.
- **Blocks and lanes**: every film and text block lies on the open water beside its landmark on the map (pontoon, rocks, jetty, islands), never on it, and the yacht's lane runs between the two. Block places are in `index.css`, the lane in `chart.ts`; move them together. `tests/e2e/lane.spec.ts` holds both rules at six window sizes.
- **Map pictures**: replacing tiles means new water masks (`public/img/map/*-water.png`) and a new course in `chart.ts`.
- **Reduced motion or no script**: nothing follows the scroll, no film plays, the yacht lies at the start and at anchor. Films also stay still with the browser's data saver.
- **Films**: names are files in `public/video/` with a still of the same name in `public/img/film/`; `-s` is the phone version. Sources and licences are in `docs/video-credits.md`.

## Build

`vite build` and then `scripts/prerender.mjs`, which writes the full page into `dist/index.html`. The browser hydrates it. No server side.
