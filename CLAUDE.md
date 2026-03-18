# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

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
- **Linting/Formatting**: Biome (tab indentation, double quotes)
- **Testing**: Vitest + @testing-library/react with jsdom
- **Language**: TypeScript (strict mode)

## Architecture

**Routing**: File-based via TanStack Router. Route files live in `src/routes/`. The route tree is auto-generated into `routeTree.gen.ts` (read-only, excluded from linting). Add new pages by creating files in `src/routes/`.

**Root layout** (`src/routes/__root.tsx`): Wraps all pages with Header, Footer, meta tags, and a theme initialization script that runs before hydration to prevent flash.

**Theme system** (`src/components/ThemeToggle.tsx`): Cycles light → dark → auto. Persists to localStorage (key: `'theme'`). Sets `data-theme` attribute on `<html>`. The pre-hydration script in `__root.tsx` reads this to avoid FOUC.

**Styling layers** (`src/styles.css`): CSS custom properties define the color palette with light/dark variants. Tailwind's `@theme` block extends these. Custom utility classes (`.island-shell`, `.feature-card`, `.nav-link`, `.rise-in`, `.display-title`) provide reusable design patterns.

**Import aliases**: Use `#/*` (preferred) or `@/*` — both map to `src/*`.

## Conventions

- Components are default-exported functional components in `src/components/`
- Use TanStack Router's `Link` component for navigation (supports `activeProps` for active state styling)
- Biome handles import organization automatically on save
- `routeTree.gen.ts` is auto-generated — never edit it manually
