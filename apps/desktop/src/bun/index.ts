/**
 * Desktop Main Process Entrypoint (`src/bun/index.ts`)
 *
 * In Electrobun, a desktop app has two sides:
 * 1. The "main process" (this folder) — runs natively on the OS with access to windows, native menus, system screens, deep links, and the auto-updater.
 * 2. The "webview" (`apps/web`) — renders the React UI inside Chromium (CEF).
 *
 * This entrypoint wires everything together: it resolves whether to load the local Vite
 * dev server or the packaged `views://` bundle, opens the main application window, and
 * attaches fullscreen sync, the auto-updater, native menus, and webview message handlers.
 */

import { BrowserWindow, Screen, Updater } from "electrobun/main";

import { getMainViewUrl } from "./dev-server";
import { setupFullScreenSync } from "./fullscreen";
import { registerHostEvents } from "./host-events";
import { setupApplicationMenu } from "./menu";
import { buildViewsPreload } from "./preload";
import { createDesktopUpdater } from "./updater";
import { enforceMinWindowSize, MIN_WINDOW_HEIGHT, MIN_WINDOW_WIDTH } from "./window-bounds";

const channel = await Updater.localInfo.channel();
const isDev = channel === "dev";
const isMacOS = process.platform === "darwin";
const url = await getMainViewUrl(isDev);
const { workArea } = Screen.getPrimaryDisplay();

const mainWindow = new BrowserWindow({
	title: "Ghurki Cricket",
	url,
	preload: url.startsWith("views://") ? buildViewsPreload(isDev) : undefined,
	titleBarStyle: isMacOS ? "hiddenInset" : "default",
	trafficLightOffset: isMacOS ? { x: 8, y: 8 } : undefined,
	frame: {
		x: workArea.x,
		y: workArea.y,
		width: Math.max(workArea.width, MIN_WINDOW_WIDTH),
		height: Math.max(workArea.height, MIN_WINDOW_HEIGHT),
	},
});

const updater = await createDesktopUpdater({
	isDev,
	executeJavascript: (script) => mainWindow.webview.executeJavascript(script),
});

enforceMinWindowSize(mainWindow);

setupFullScreenSync(mainWindow, () => updater.onDomReady());

setupApplicationMenu({
	mainWindow,
	url,
	onCheckForUpdates: () => {
		void updater.check(false);
	},
});

registerHostEvents({ mainWindow, updater });

console.log("Electrobun desktop shell started.");
