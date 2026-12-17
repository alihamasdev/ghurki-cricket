/// <reference types="vite/client" />

/**
 * Compile-time build target flag injected by Vite `define`:
 * - `false` in production web builds (`vite.config.ts`)
 * - `true` in desktop builds (`vite.desktop.config.ts`)
 * - `null` in dev server (`vite dev`) so browser and Electrobun HMR both detect desktop at runtime
 */
declare const __IS_DESKTOP__: boolean | null;
