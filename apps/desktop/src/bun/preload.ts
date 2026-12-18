/**
 * Webview Preload Scripts (`src/bun/preload.ts`)
 *
 * A "preload" script is JavaScript that Electrobun injects into the webview before the React app boots. We use it for two things when serving from `views://`:
 * 1. Route restoration: When the user triggers Cmd+R ("Reload Page"), `views://` always
 *    reloads `index.html` at `/`, so we restore the saved TanStack Router path before React mounts.
 * 2. Production browser guards: Suppresses Chromium's default right-click menu ("Inspect Element")
 *    and DevTools shortcuts in packaged builds, forwarding editable/selection right-clicks to
 *    the main process so a native OS Copy/Paste menu is shown instead.
 */

export const RELOAD_PATH_STORAGE_KEY = "__ghurki_reload_path__";
export const SKIP_SPLASH_STORAGE_KEY = "__ghurki_skip_splash__";

/**
 * Builds the inline script injected only in production builds to block Chromium DevTools
 * shortcuts and replace the browser right-click menu with native OS edit actions.
 */
const buildProductionGuards = (): string => {
	return [
		`(() => {`,
		`  window.addEventListener("contextmenu", (event) => {`,
		`    event.preventDefault();`,
		`    const target = event.target instanceof Element ? event.target : null;`,
		`    const isEditable = Boolean(target && target.closest('input, textarea, [contenteditable=""], [contenteditable="true"]'));`,
		`    const hasSelection = Boolean(window.getSelection()?.toString().trim());`,
		`    if ((isEditable || hasSelection) && typeof window.__electrobunSendToHost === "function") {`,
		`      window.__electrobunSendToHost({ type: "show-context-menu", isEditable, hasSelection });`,
		`    }`,
		`  }, true);`,
		`  window.addEventListener("keydown", (event) => {`,
		`    const key = event.key.toLowerCase();`,
		`    const isMacDevTools = event.metaKey && event.altKey && (key === "i" || key === "j" || key === "c" || key === "u");`,
		`    const isWinDevTools = event.ctrlKey && event.shiftKey && (key === "i" || key === "j" || key === "c");`,
		`    if (event.key === "F12" || isMacDevTools || isWinDevTools) {`,
		`      event.preventDefault();`,
		`    }`,
		`  }, true);`,
		`})();`,
	].join("\n");
};

/**
 * Combines route-reload restoration with production-only browser guards into a single
 * preload script string passed to `new BrowserWindow({ preload })`.
 */
export function buildViewsPreload(isDev: boolean): string {
	return [
		`(() => {`,
		`  const savedPath = sessionStorage.getItem(${JSON.stringify(RELOAD_PATH_STORAGE_KEY)});`,
		`  sessionStorage.removeItem(${JSON.stringify(RELOAD_PATH_STORAGE_KEY)});`,
		`  history.replaceState(null, "", savedPath || "/");`,
		`})();`,
		isDev ? "" : buildProductionGuards(),
	]
		.filter(Boolean)
		.join("\n");
}
