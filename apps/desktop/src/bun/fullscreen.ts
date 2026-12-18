/**
 * Native Fullscreen State Synchronizer (`src/bun/fullscreen.ts`)
 *
 * On macOS (`titleBarStyle: "hiddenInset"`), the red/yellow/green window traffic lights sit inside
 * the top-left of our web header, so the UI shifts slightly to leave space for them. When the window
 * enters native macOS fullscreen, those traffic lights auto-hide — this module notifies the React UI
 * whenever the window's fullscreen state changes so the header layout adjusts smoothly.
 */

import type { BrowserWindow } from "electrobun/main";

/**
 * Listens for window resizes and initial DOM load, broadcasting `window.__electrobunFullScreen`
 * and `desktop-fullscreen-change` events to the webview whenever fullscreen state changes.
 */
export function setupFullScreenSync(mainWindow: BrowserWindow, onDomReady?: () => void): void {
	let lastFullScreen: boolean | null = null;

	const syncFullScreenState = (force = false) => {
		const isFullScreen = mainWindow.isFullScreen();

		if (!force && isFullScreen === lastFullScreen) {
			return;
		}

		lastFullScreen = isFullScreen;
		mainWindow.webview.executeJavascript(
			`window.__electrobunFullScreen = ${isFullScreen}; window.dispatchEvent(new CustomEvent("desktop-fullscreen-change", { detail: { isFullScreen: ${isFullScreen} } }));`,
		);
	};

	mainWindow.on("resize", () => syncFullScreenState());

	mainWindow.webview.on("dom-ready", () => {
		syncFullScreenState(true);
		onDomReady?.();
	});
}
