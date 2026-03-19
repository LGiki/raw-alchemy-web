# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This project is a WebAssembly (WASM) port of [Raw-Alchemy](https://github.com/shenmintao/Raw-Alchemy), bringing its capabilities directly to the web browser. While the original Raw-Alchemy relies on the native `libraw` library as its backend, this port utilizes [LibRaw-Wasm](https://github.com/ybouane/LibRaw-Wasm) to achieve the same RAW image processing functionality entirely client-side.

## Commands

```bash
bun dev          # Dev server on port 3000
bun run build    # Production build
bun run preview  # Preview production build
bun test         # Run vitest tests
bun run format   # Format with Biome
bun run lint     # Lint with Biome
bun run check    # Run all Biome checks (lint + format)
```

## Tech Stack

- **Framework**: React 19 + TanStack Start (SSR-capable) + TanStack Router (file-based routing)
- **Build**: Vite 7 with Bun as package manager
- **Styling**: Tailwind CSS 4 with custom CSS variables for theming (light/dark)
- **Icons**: lucide-react
- **RAW Decoding**: libraw-wasm (WASM-compiled LibRaw)
- **Linting/Formatting**: Biome (tab indentation, double quotes)
- **Testing**: Vitest + @testing-library/react with jsdom
- **Language**: TypeScript (strict mode, ES2022 target, bundler module resolution)

## Architecture

### Routing

File-based via TanStack Router. Route files live in `src/routes/`. The route tree is auto-generated into `routeTree.gen.ts` (read-only, excluded from linting). Add new pages by creating files in `src/routes/`.

**Routes**:
- `/` — Landing page with hero, feature cards, and "How It Works" walkthrough
- `/process` — Main processing UI (renders `ProcessingUI` component)
- `/about` — Project description and processing pipeline explanation

### Layout & Theme

**Root layout** (`src/routes/__root.tsx`): Wraps all pages with Header, Footer, meta tags, and an inline theme initialization script that runs before hydration to prevent FOUC.

**Theme system** (`src/components/ThemeToggle.tsx`): Cycles light → dark → auto. Persists to localStorage (key: `'theme'`). Sets `data-theme` attribute on `<html>`.

### Styling

`src/styles.css` defines the design system: CSS custom properties for color palette (light/dark variants via `data-theme`), Tailwind `@theme` extension, and custom utility classes (`.island-shell`, `.feature-card`, `.nav-link`, `.rise-in`, `.display-title`, `.control-select`, `.control-btn`, `.control-btn-active`, `.control-btn-primary`). Fonts: Fraunces (serif, display) and Manrope (sans-serif, UI) from Google Fonts.

### Image Processing Pipeline (`src/lib/`)

The core processing logic lives in `src/lib/processing/` and follows this pipeline:

1. **RAW Decode** — libraw-wasm decodes RAW files to 8-bit sRGB pixels (main thread)
2. **sRGB → Linear** — Remove gamma curve (`srgbToLinearInPlace`)
3. **sRGB → ProPhoto RGB** — Matrix color space conversion (`colorMatrices.ts`)
4. **Exposure** — Auto metering (5 strategies in `metering.ts`) or manual EV adjustment (`exposure.ts`)
5. **Saturation/Contrast** — In-place boost (1.25 saturation, 1.1 contrast)
6. **ProPhoto → Target Gamut + Log Encoding** — Matrix to target gamut, then log curve encoding (`logCurves.ts` — 13 log spaces)
7. **LUT Application** — Optional 3D LUT via tetrahedral interpolation (`lutInterpolation.ts`)
8. **Float → RGBA** — Convert float32 to Uint8ClampedArray for canvas display

All color math uses in-place Float32Array operations to minimize GC pressure.

**Key modules**:
- `types.ts` — Shared types (LogSpace, MeteringMode, ProcessingOptions, ProcessedImage, ImageMetadata, LutData) and mappings (LOG_SPACE_TO_GAMUT, LOG_ENCODING_MAP, METERING_MODE_OPTIONS)
- `processing/pipeline.ts` — Orchestrates the full processing flow
- `processing/colorConversion.ts` — Gamma, float↔int conversions
- `processing/colorMatrices.ts` — Color space matrices (sRGB, ProPhoto, per-gamut)
- `processing/logCurves.ts` — 13 log encoders (F-Log, F-Log2, V-Log, S-Log3, Canon Log 2/3, LogC3/4, N-Log, L-Log, Log3G10, D-Log)
- `processing/metering.ts` — 5 metering strategies (average, center-weighted, highlight-safe, hybrid, matrix)
- `processing/exposure.ts` — Gain, saturation/contrast, clamping
- `processing/lutInterpolation.ts` — Tetrahedral 3D LUT interpolation
- `processing/lutParser.ts` — .cube LUT file parser

### Worker Architecture (`src/lib/worker/`)

- `workerClient.ts` — Main-thread entry point. Decodes RAW via libraw-wasm, extracts camera metadata, sends decoded pixels to the worker, handles progress events.
- `processing.worker.ts` — Web Worker running `runPipeline()` for CPU-intensive color processing. Returns RGBA Uint8ClampedArray via transferable.

### Components (`src/components/`)

- `Header.tsx` / `Footer.tsx` — Site-wide nav and footer
- `ThemeToggle.tsx` — Light/dark/auto theme cycling
- `ProcessingUI.tsx` — Main orchestrator for the /process page; manages file, settings, processing state, and results
- `FileDropZone.tsx` — Drag-and-drop + file picker for RAW files (.cr2, .cr3, .nef, .arw, .dng, .raf, .rw2, .orf, .pef, .srw)
- `ControlPanel.tsx` — Sidebar with all processing settings (log space, LUT, exposure, white balance, format, quality, process button)
- `ImagePreview.tsx` — Canvas-based display of processed pixels
- `MetadataDisplay.tsx` — Camera metadata display (make, model, ISO, shutter, aperture, focal length)
- `ExportButton.tsx` — Download as JPEG (with quality slider) or PNG via offscreen canvas
- `ExposureControl.tsx` — Auto (5 metering modes) or manual (EV slider -5 to +5) exposure
- `LogSpaceSelect.tsx` — Grouped dropdown of 13 log spaces by manufacturer
- `LutLoader.tsx` — .cube LUT file loader with parsing and clear

### Build Configuration

Vite config (`vite.config.ts`) includes: TanStack Start plugin, TanStack Router plugin (auto-generates route tree), devtools plugin, Tailwind CSS plugin, React plugin, vite-tsconfig-paths. Workers use ES module format. libraw-wasm is excluded from dep optimization (pre-compiled WASM).

**Import aliases**: Use `#/*` (preferred) or `@/*` — both map to `src/*`.

## Conventions

- Components are default-exported functional components in `src/components/`
- Use TanStack Router's `Link` component for navigation (supports `activeProps` for active state styling)
- Biome handles import organization automatically on save
- `routeTree.gen.ts` is auto-generated — never edit it manually
- Processing code favors in-place mutation on typed arrays for performance
