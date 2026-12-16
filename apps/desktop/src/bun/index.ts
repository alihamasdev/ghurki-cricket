import Electrobun, { ApplicationMenu, BrowserWindow, Screen, Updater, Utils } from "electrobun/main";
import { z } from "zod";

const DEV_SERVER_PORT = 3000;
const DEV_SERVER_URL = `http://localhost:${DEV_SERVER_PORT}`;
const DEV_SERVER_RETRIES = 10;
const DEV_SERVER_RETRY_DELAY_MS = 250;
const AUTH_CALLBACK_PREFIX = "ghurki-cricket://auth/callback";

const hostMessageSchema = z.object({
	type: z.literal("open-external"),
	url: z.url().refine((value) => value.startsWith("http://") || value.startsWith("https://")),
});

const hostMessageDetailSchema = z.union([
	hostMessageSchema,
	z
		.string()
		.transform((value, ctx) => {
			try {
				return JSON.parse(value);
			} catch {
				ctx.addIssue({ code: "custom", message: "Invalid JSON" });

				return z.NEVER;
			}
		})
		.pipe(hostMessageSchema),
]);

const hostMessageEventSchema = z.object({
	data: z.object({ detail: hostMessageDetailSchema }).optional(),
});

const openUrlEventSchema = z.object({
	data: z.object({ url: z.string() }).optional(),
});

const menuActionEventSchema = z.object({
	data: z.object({ action: z.string() }).optional(),
});

async function isDevServerReady(): Promise<boolean> {
	for (let attempt = 0; attempt < DEV_SERVER_RETRIES; attempt++) {
		try {
			await fetch(DEV_SERVER_URL, { method: "HEAD" });

			return true;
		} catch {
			if (attempt < DEV_SERVER_RETRIES - 1) {
				await Bun.sleep(DEV_SERVER_RETRY_DELAY_MS);
			}
		}
	}

	return false;
}

async function getMainViewUrl(): Promise<string> {
	const channel = await Updater.localInfo.channel();

	if (channel === "dev") {
		if (await isDevServerReady()) {
			console.log(`HMR enabled: Using web dev server at ${DEV_SERVER_URL}`);

			return DEV_SERVER_URL;
		}

		console.log("Web dev server not running. Run dev:hmr for live reload.");
	}

	return "views://ghurki-cricket/index.html";
}

const url = await getMainViewUrl();
const { workArea } = Screen.getPrimaryDisplay();

const RELOAD_PATH_STORAGE_KEY = "__ghurki_reload_path__";
const SKIP_SPLASH_STORAGE_KEY = "__ghurki_skip_splash__";

const viewsPreload = [
	`(() => {`,
	`  const savedPath = sessionStorage.getItem(${JSON.stringify(RELOAD_PATH_STORAGE_KEY)});`,
	`  sessionStorage.removeItem(${JSON.stringify(RELOAD_PATH_STORAGE_KEY)});`,
	`  history.replaceState(null, "", savedPath || "/");`,
	`})();`,
].join("\n");

const mainWindow = new BrowserWindow({
	title: "Ghurki Cricket",
	url,
	preload: url.startsWith("views://") ? viewsPreload : undefined,
	titleBarStyle: "hiddenInset",
	trafficLightOffset: { x: 16, y: 16 },
	frame: {
		x: workArea.x,
		y: workArea.y,
		width: workArea.width,
		height: workArea.height,
	},
});

const fullScreenAccelerator = process.platform === "darwin" ? "Control+Command+F" : "F11";

ApplicationMenu.setApplicationMenu([
	{
		label: "Ghurki Cricket",
		submenu: [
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

Electrobun.events.on("host-message", (event: { data?: { detail?: unknown } }) => {
	const parsedEvent = hostMessageEventSchema.safeParse(event);

	if (!parsedEvent.success || !parsedEvent.data.data) {
		return;
	}

	Utils.openExternal(parsedEvent.data.data.detail.url);
});

Electrobun.events.on("open-url", (event: { data?: { url?: string } }) => {
	const parsedEvent = openUrlEventSchema.safeParse(event);
	const incomingUrl = parsedEvent.success ? parsedEvent.data.data?.url : undefined;

	if (!incomingUrl?.startsWith(AUTH_CALLBACK_PREFIX)) {
		return;
	}

	mainWindow.focus();
	mainWindow.webview.executeJavascript(
		`window.dispatchEvent(new CustomEvent("desktop-auth-callback", { detail: { url: ${JSON.stringify(incomingUrl)} } }));`,
	);
});

console.log("Electrobun desktop shell started.");
