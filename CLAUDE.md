# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # start local dev server (Vite)
npm run build      # type-check (tsc -b) then bundle
npm run lint       # ESLint
npm run preview    # preview production build locally
npm run icons      # regenerate public/icons/* from public/icon.png
npm run deploy     # deploy dist/ to GitHub Pages via gh-pages
```

No test suite is configured.

## PWA

The site is installable as a standalone app. `vite-plugin-pwa` (generateSW + Workbox) generates `dist/sw.js` and `dist/manifest.webmanifest`; the manifest, precache and runtime-caching rules live in `vite.config.ts`.

- Icons in `public/icons/` are generated from `public/icon.png` by `scripts/generate-pwa-icons.mjs` — re-run `npm run icons` after changing the source icon.
- There is no in-page install button: users install through the browser's own UI (address-bar install icon / menu). The page UI is intentionally left untouched.
- The Service Worker only registers in production builds (`devOptions.enabled: false`), so `npm run preview` is required to test installability locally.

## Architecture

Single-view SPA that renders geolocated news as animated pulsing dots on an interactive 3D globe.

**Stack:** React 19 + TypeScript, Vite 7, MapLibre GL 5, Supabase (PostgreSQL + realtime)

**Component tree:** `main.tsx` → `<App>` → `<Map>` + `<NewsSidebar>`（App uses `useNews` hook for data）

- `useNews` — data hook. Owns `news: NewsItem[]` state, fetches initial data from Supabase, and subscribes to `postgres_changes` for real-time inserts (capped at 100 items). Returns `{ news, displayData, sidebarOpen, mapRef, ... }`.
- `Map` — rendering layer. Initializes a MapLibre globe once (first `useEffect`), then syncs the GeoJSON source when `newsData` changes (second `useEffect`). Uses `newsDataRef` to avoid stale closures inside map event handlers.
- `NewsSidebar` — UI panel with type-filtered news list.
- `lib/supabase.ts` — Supabase client singleton (anon key is intentionally public for client-side use).
- `types.ts` — shared types (`NewsItem`).

**Globe setup:** ArcGIS satellite tiles + label overlay + lat/lng graticule grid, `projection: { type: 'globe' }`.

**Custom marker:** `createPulsingDot` implements `maplibregl.StyleImageInterface` using Canvas 2D with triple-ripple animation driven by `performance.now()`.

**Realtime reconnect:** on re-subscribe after disconnect, initial data is re-fetched; guarded by `isFirstLoad` ref to skip the very first subscription event.
