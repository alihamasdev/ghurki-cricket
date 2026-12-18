/**
 * Native OS Application Menu (`src/bun/menu.ts`)
 *
 * Configures the top OS menu bar (on macOS: "Ghurki Cricket", "Edit", "View", "Window")
 * and handles custom menu actions such as "Check for Updates...", Cmd+R page reload
 * (preserving the current SPA route and skipping the splash screen), hard reload, and fullscreen.
 */

import Electrobun, { ApplicationMenu, type BrowserWindow } from "electrobun/main";
import { z } from "zod";

import { RELOAD_PATH_STORAGE_KEY, SKIP_SPLASH_STORAGE_KEY } from "./preload";

const menuActionEventSchema = z.object({
	data: z.object({ action: z.string() }).optional(),
});

type SetupApplicationMenuOptions = {
	mainWindow: BrowserWindow;
	url: string;
	onCheckForUpdates: () => void;
};

/**
 * Registers the native OS menu bar and binds keyboard accelerators / click handlers
 * to window, reload, and updater actions.
 */
export function setupApplicationMenu({ mainWindow, url, onCheckForUpdates }: SetupApplicationMenuOptions): void {
	const fullScreenAccelerator = process.platform === "darwin" ? "Control+Command+F" : "F11";

	ApplicationMenu.setApplicationMenu([
		{
			label: "Ghurki Cricket",
			submenu: [
				{ label: "Check for Updates...", action: "check-for-updates" },
				{ type: "separator" },
				{ label: "Hide Ghurki Cricket", action: "hide", accelerator: "CommandOrControl+H" },
				{ role: "hideOthers" },
				{ role: "showAll" },
				{ type: "separator" },
				{ role: "quit", accelerator: "CommandOrControl+Q" },
			],
		},
		{
			label: "Edit",
			submenu: [
				{ role: "undo" },
				{ role: "redo" },
				{ type: "separator" },
				{ role: "cut" },
				{ role: "copy" },
				{ role: "paste" },
				{ role: "selectAll" },
			],
		},
		{
			label: "View",
			submenu: [
				{ label: "Reload Page", action: "reload-page", accelerator: "CommandOrControl+R" },
				{ label: "Hard Reload", action: "hard-reload", accelerator: "CommandOrControl+Shift+R" },
				{ type: "separator" },
				{ label: "Toggle Full Screen", action: "toggle-fullscreen", accelerator: fullScreenAccelerator },
			],
		},
		{
			label: "Window",
			submenu: [
				{ label: "Minimize", action: "minimize", accelerator: "CommandOrControl+M" },
				{ role: "close", accelerator: "CommandOrControl+W" },
			],
		},
	]);

	Electrobun.events.on("application-menu-clicked", (event: { data?: { action?: string } }) => {
		const parsedEvent = menuActionEventSchema.safeParse(event);

		if (!parsedEvent.success || !parsedEvent.data.data) {
			return;
		}

		switch (parsedEvent.data.data.action) {
			case "check-for-updates":
				onCheckForUpdates();
				break;
			case "hide":
				mainWindow.hide();
				break;
			case "minimize":
				mainWindow.minimize();
				break;
			case "toggle-fullscreen":
				mainWindow.setFullScreen(!mainWindow.isFullScreen());
				break;
			case "reload-page":
				if (url.startsWith("views://")) {
					mainWindow.webview.executeJavascript(
						`sessionStorage.setItem(${JSON.stringify(SKIP_SPLASH_STORAGE_KEY)}, "1"); sessionStorage.setItem(${JSON.stringify(RELOAD_PATH_STORAGE_KEY)}, location.pathname + location.search + location.hash);`,
					);
					mainWindow.webview.loadURL(url);
				} else {
					mainWindow.webview.executeJavascript(
						`sessionStorage.setItem(${JSON.stringify(SKIP_SPLASH_STORAGE_KEY)}, "1"); window.location.reload();`,
					);
				}

				break;
			case "hard-reload":
				mainWindow.webview.executeJavascript(
					`sessionStorage.removeItem(${JSON.stringify(SKIP_SPLASH_STORAGE_KEY)}); sessionStorage.removeItem(${JSON.stringify(RELOAD_PATH_STORAGE_KEY)});`,
				);
				mainWindow.webview.loadURL(url);
				break;
		}
	});
}
