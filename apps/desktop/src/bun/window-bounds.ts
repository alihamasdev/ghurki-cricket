/**
 * Desktop Window Minimum Size Guard (`src/bun/window-bounds.ts`)
 *
 * Electrobun's `BrowserWindow` does not yet expose native `minWidth` / `minHeight` options,
 * so users could otherwise drag the window down to an unusable mobile-sized sliver.
 * This module listens to window `resize` events and clamps the frame back to a comfortable
 * minimum desktop size (`768×540`) whenever it shrinks too small.
 */

import type { BrowserWindow } from "electrobun/main";

export const MIN_WINDOW_WIDTH = 768;
export const MIN_WINDOW_HEIGHT = 540;

/**
 * Attaches a resize guard to `mainWindow` that prevents the window from being resized
 * smaller than `MIN_WINDOW_WIDTH × MIN_WINDOW_HEIGHT`.
 */
export function enforceMinWindowSize(mainWindow: BrowserWindow): void {
	let isClamping = false;

	mainWindow.on("resize", () => {
		if (isClamping || mainWindow.isFullScreen() || mainWindow.isMinimized()) {
			return;
		}

		const { width, height } = mainWindow.getSize();
		const nextWidth = Math.max(width, MIN_WINDOW_WIDTH);
		const nextHeight = Math.max(height, MIN_WINDOW_HEIGHT);

		if (nextWidth === width && nextHeight === height) {
			return;
		}

		isClamping = true;

		try {
			mainWindow.setSize(nextWidth, nextHeight);
		} finally {
			isClamping = false;
		}
	});
}
