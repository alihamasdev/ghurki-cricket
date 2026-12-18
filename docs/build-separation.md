# Web & Desktop Build Separation

`apps/web` is the single frontend codebase for both the public website (hosted on Vercel) and the Electrobun desktop app (`apps/desktop`). Rather than shipping one shared bundle containing web-only pages and desktop-only shell code, `apps/web` produces two isolated production builds:

- **`apps/web/dist/web`** — deployed to Vercel (`vercel.json` → `services.web.outputDirectory`).
- **`apps/web/dist/desktop`** — copied into the Electrobun app bundle (`apps/desktop/electrobun.config.ts` → `webBuildDir`).

---

## Why `apps/desktop` Does Not Have Its Own Vite Config

Unlike standalone Electron apps (e.g., `electron-vite`), `apps/desktop` uses **Electrobun** (`mainProcess: "cottontail"`), which compiles and runs `apps/desktop/src/bun/index.ts` natively with Bun. All UI bundling and HMR live in `apps/web`:

- **Development (`bun run dev:desktop`)**: Electrobun connects to `apps/web`'s Vite dev server at `http://localhost:3000`.
- **Production (`bun run --cwd apps/desktop build`)**: Turborepo runs `web#build:desktop` first, and Electrobun copies `apps/web/dist/desktop` into `views/ghurki-cricket`.

---

## Vite Configuration Layout

| File                              | Purpose                                                                | Output         |
| --------------------------------- | ---------------------------------------------------------------------- | -------------- |
| `apps/web/vite.shared.ts`         | Shared dev server proxy rules and Rolldown vendor chunk splitting      | —              |
| `apps/web/vite.config.ts`         | Web dev server (`vite dev`) and web production build (`bun run build`) | `dist/web`     |
| `apps/web/vite.desktop.config.ts` | Desktop production build (`bun run build:desktop`)                     | `dist/desktop` |

### What Each Target Includes / Excludes

| Feature                                                                                                                                                                                        | `dist/web`                                    | `dist/desktop`                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------- |
| Web-only routes (`/privacy-policy`, `/terms-of-service`, future download/handoff pages)                                                                                                        | Included                                      | **Excluded** (replaced with redirect stubs; no lazy chunks emitted) |
| Prerendered SEO HTML folders (`matches/index.html`, etc.)                                                                                                                                      | Included                                      | **Excluded**                                                        |
| `robots.txt` & `sitemap.xml`                                                                                                                                                                   | Included                                      | **Excluded**                                                        |
| Google Analytics (`gtag.js`)                                                                                                                                                                   | Included                                      | **Excluded**                                                        |
| Runtime OG/Twitter meta generation (`src/lib/seo.ts`)                                                                                                                                          | Full meta tags                                | Title only (`{ meta: [{ title }] }`)                                |
| Desktop shell helpers (`src/lib/desktop/index.ts`)                                                                                                                                             | **Excluded** (aliased to `web.ts` no-op stub) | Included                                                            |
| Desktop pinch-to-zoom blocking, 600ms splash delay, external-browser OAuth & deep-link callback listener, macOS traffic-light padding logic, desktop OTA update button (`DesktopUpdateButton`) | **Dead-code eliminated**                      | Included                                                            |

---

## Compile-Time (`__IS_DESKTOP__`) vs. Runtime (`isDesktopApp()`)

We intentionally use **both** a compile-time constant (`__IS_DESKTOP__`, declared in `apps/web/src/vite-env.d.ts`) and a runtime helper (`isDesktopApp()` in `apps/web/src/lib/desktop/index.ts`).

### How `__IS_DESKTOP__` Is Defined

| Command                                      | `__IS_DESKTOP__` | Meaning                                                 |
| -------------------------------------------- | ---------------- | ------------------------------------------------------- |
| `vite build` (`vite.config.ts`)              | `false`          | Production web build                                    |
| `vite build --config vite.desktop.config.ts` | `true`           | Production desktop build                                |
| `vite dev` (`vite.config.ts`)                | `null`           | Local dev server (shared by browser and Electrobun HMR) |

### Why Both Are Necessary

1. **Why `isDesktopApp()` alone is not enough**: Bundlers cannot prove at build time what a runtime function imported from another module will return, so they keep both `if` and `else` branches in the output JS. Prefixing with `__IS_DESKTOP__` lets Vite replace it with a literal `true`/`false` before bundling, allowing Rolldown to **physically delete** the unreachable branch and its dependencies (e.g., `zod` in `auth.ts`, `<SidebarFooter>` in `app-sidebar.tsx`).
2. **Why `__IS_DESKTOP__` alone is not enough**:
   - **Shared dev server**: During `bun run dev:desktop`, Electrobun loads the same `http://localhost:3000` dev server that you open in Chrome/Safari. Because `__IS_DESKTOP__` is `null` in dev, `isDesktopApp()` checks `window.__electrobun` at runtime so Chrome renders web UI and Electrobun renders desktop UI simultaneously. Without `&& isDesktopApp()`, opening `localhost:3000` in Chrome would run desktop OAuth redirects, splash delays, and pinch-to-zoom blocking; without `&& !isDesktopApp()`, `dev:desktop` would display web-only UI like the legal footer.
   - **OS detection**: The same `dist/desktop` bundle runs on both macOS and Windows, so `isDesktopApp("mac")` and `isDesktopApp("windows")` are needed at runtime to check `window.__electrobunPlatform`.

### Guard Patterns to Follow

- **Web-only UI / logic** (stripped from `dist/desktop`, still works in `dev:desktop`):
  ```ts
  const showWebOnlyUi = __IS_DESKTOP__ !== true && !isDesktopApp();
  ```
- **Desktop-only UI / logic** (stripped from `dist/web`, still works in browser `vite dev`):
  ```ts
  if (__IS_DESKTOP__ !== false && isDesktopApp()) {
  	// desktop-only code
  }
  ```

### Desktop Module Aliasing (`src/lib/desktop/`)

- `apps/web/src/lib/desktop/index.ts` — real Electrobun bridge (`window.__electrobun*`, `openExternalUrl`, `useIsDesktopFullScreen`).
- `apps/web/src/lib/desktop/web.ts` — minimal no-op stub returning `false` for all helpers (no `useSyncExternalStore`, no event listeners).

During `vite build` (web production), `vite.config.ts` aliases `@/lib/desktop` → `src/lib/desktop/web.ts`, ensuring `desktop/index.ts` is never bundled into `dist/web`.

---

## Custom Vite Plugins (`@ghurki-cricket/vite-plugins`)

All custom Vite plugins live in `packages/vite-plugins/src/` so the Vite config files stay declarative and clean:

| Plugin                                   | File                    | Used In                  | Description                                                                                                                                                          |
| ---------------------------------------- | ----------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `seo(options?)`                          | `src/seo.ts`            | `vite.config.ts`         | Generates prerendered route `index.html` files with OpenGraph/Twitter/canonical tags into Vite's resolved `outDir`.                                                  |
| `analytics({ id })`                      | `src/analytics.ts`      | `vite.config.ts`         | Injects the Google Analytics `gtag.js` script into `<head>` during production builds using the configured measurement ID.                                            |
| `excludeRoutes({ routes, redirectTo? })` | `src/exclude-routes.ts` | `vite.desktop.config.ts` | Replaces excluded TanStack Router route files with minimal `redirect({ to })` stubs and verifies no navigation links to excluded routes survive in the final bundle. |
| `stripFiles(files)`                      | `src/strip-files.ts`    | `vite.desktop.config.ts` | Removes web-only static files copied from `public/` (e.g. `robots.txt`, `sitemap.xml`) from Vite's resolved `outDir`.                                                |

### Why `excludeRoutes` Stubs Routes Instead of Ignoring Them in TanStack Router

If `@tanstack/router-plugin` ignored web-only route files during desktop builds, it would rewrite `src/routeTree.gen.ts` on disk—causing git churn and breaking TypeScript `<Link to="...">` checks across the shared codebase.

Instead, `vite.desktop.config.ts` sets `enableRouteGeneration: false` and `excludeRoutes`:

1. Matches route files in `src/routes/**/*.tsx` by normalizing their `createFileRoute("...")` ID (stripping pathless segments like `_legal` or `_web`).
2. Replaces matched modules with a tiny `beforeLoad` redirect stub (no `component`, so TanStack Router's `autoCodeSplitting` emits **zero** lazy chunk files for them).
3. Keeps `excludedRoutes` type-safe via `Array<keyof FileRoutesByTo>` imported from `src/routeTree.gen.ts`.

---

## Adding a New Web-Only Page

1. Create the route file under `apps/web/src/routes/` (for example, `src/routes/_web/download.tsx`).
2. Run `bun run --cwd apps/web check-types` (or let `vite dev` run) so `routeTree.gen.ts` includes the new route.
3. Add the route path (e.g. `"/download"`) to `excludedRoutes` in `apps/web/vite.desktop.config.ts`.
4. Guard any `<Link to="/download">` or `navigate({ to: "/download" })` in shared components with `__IS_DESKTOP__ !== true && !isDesktopApp()`.

---

## Safeguards & Failure Modes

- **Typo or removed route in `excludedRoutes`**: Caught immediately by TypeScript (`bun run check-types`), because `excludedRoutes` is typed as `Array<keyof FileRoutesByTo>`.
- **Forgotten desktop guard on a `<Link>` or `navigate()` to an excluded route**: Caught at build time by `excludeRoutes`'s `generateBundle` check. After Rolldown finishes dead-code elimination, the plugin scans all emitted JS chunks for any remaining `to: "<excludedRoute>"` references and **fails the desktop build** with an error naming the leaked route and chunk:
  ```text
  Excluded route(s) are still referenced in navigation links: "/privacy-policy" in assets/index-....js. Guard them with __IS_DESKTOP__ !== true.
  ```
- **Runtime navigation to an excluded route**: Even if something navigates directly to an excluded URL in the desktop app, the route's stub throws `redirect({ to: "/" })` in `beforeLoad`, safely returning the user to `/` without crashing.
