import Electrobun, { BrowserWindow, Screen, Updater, Utils } from "electrobun/main";
import { z } from "zod";

const DEV_SERVER_PORT = 3000;
const DEV_SERVER_URL = `http://localhost:${DEV_SERVER_PORT}`;
const AUTH_CALLBACK_PREFIX = "ghurki-cricket://auth/callback";

const hostMessageSchema = z.object({
	type: z.literal("open-external"),
	url: z.url().refine((value) => value.startsWith("http://") || value.startsWith("https://")),
});

const hostMessageEventSchema = z.object({
	data: z.object({ detail: z.string() }).optional(),
});

const openUrlEventSchema = z.object({
	data: z.object({ url: z.string() }).optional(),
});

async function getMainViewUrl(): Promise<string> {
	const channel = await Updater.localInfo.channel();

	if (channel === "dev") {
		try {
			await fetch(DEV_SERVER_URL, { method: "HEAD" });
			console.log(`HMR enabled: Using web dev server at ${DEV_SERVER_URL}`);

			return DEV_SERVER_URL;
		} catch {
			console.log("Web dev server not running. Run dev:hmr for live reload.");
		}
	}

	return "views://mainview/index.html";
}

const url = await getMainViewUrl();
const { workArea } = Screen.getPrimaryDisplay();

const mainWindow = new BrowserWindow({
	title: "Ghurki Cricket",
	url,
	preload: url.startsWith("views://") ? 'history.replaceState(null, "", "/");' : undefined,
	titleBarStyle: "hiddenInset",
	trafficLightOffset: { x: 16, y: 16 },
	frame: {
		x: workArea.x,
		y: workArea.y,
		width: workArea.width,
		height: workArea.height,
	},
});

Electrobun.events.on("host-message", (event: { data?: { detail?: string } }) => {
	const parsedEvent = hostMessageEventSchema.safeParse(event);

	if (!parsedEvent.success || !parsedEvent.data.data) {
		return;
	}

	try {
		const message = hostMessageSchema.safeParse(JSON.parse(parsedEvent.data.data.detail));

		if (message.success) {
			Utils.openExternal(message.data.url);
		}
	} catch {
		// Ignore malformed host messages
	}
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
