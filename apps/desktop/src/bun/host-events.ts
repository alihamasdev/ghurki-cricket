/**
 * Webview IPC & Custom URL Deep-Link Bridge (`src/bun/host-events.ts`)
 *
 * Handles messages arriving in the desktop main process from two sources:
 * 1. `host-message`: Sent from the React UI or preload script via `window.__electrobunSendToHost(...)`
 *    to open external `https://` links in the user's default browser, pop up a native OS Copy/Paste
 *    context menu, or trigger OTA update actions (check, download, apply).
 * 2. `open-url`: Sent by the OS when an external browser redirects to `ghurki-cricket://auth/callback`
 *    after Supabase OAuth login, forwarding the callback URL into the webview to finish sign-in.
 */

import Electrobun, { type BrowserWindow, ContextMenu, Utils } from "electrobun/main";
import { z } from "zod";

import type { DesktopUpdater } from "./updater";

const AUTH_CALLBACK_PREFIX = "ghurki-cricket://auth/callback";

const hostMessageSchema = z.discriminatedUnion("type", [
	z.object({
		type: z.literal("open-external"),
		url: z.url().refine((value) => value.startsWith("http://") || value.startsWith("https://")),
	}),
	z.object({
		type: z.literal("show-context-menu"),
		isEditable: z.boolean(),
		hasSelection: z.boolean(),
	}),
	z.object({
		type: z.literal("check-for-updates"),
	}),
	z.object({
		type: z.literal("download-update"),
	}),
	z.object({
		type: z.literal("apply-update"),
	}),
]);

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

type RegisterHostEventsOptions = {
	mainWindow: BrowserWindow;
	updater: DesktopUpdater;
};

/**
 * Subscribes to `host-message` events from the webview and `open-url` OAuth deep links
 * from the operating system, validating all incoming payloads with Zod before acting.
 */
export function registerHostEvents({ mainWindow, updater }: RegisterHostEventsOptions): void {
	Electrobun.events.on("host-message", (event: { data?: { detail?: unknown } }) => {
		const parsedEvent = hostMessageEventSchema.safeParse(event);

		if (!parsedEvent.success || !parsedEvent.data.data) {
			return;
		}

		const message = parsedEvent.data.data.detail;

		switch (message.type) {
			case "open-external":
				Utils.openExternal(message.url);
				break;
			case "show-context-menu":
				if (message.isEditable) {
					ContextMenu.showContextMenu([{ role: "cut" }, { role: "copy" }, { role: "paste" }, { type: "separator" }, { role: "selectAll" }]);
				} else if (message.hasSelection) {
					ContextMenu.showContextMenu([{ role: "copy" }]);
				}

				break;
			case "check-for-updates":
				void updater.check(false);
				break;
			case "download-update":
				void updater.download();
				break;
			case "apply-update":
				void updater.apply();
				break;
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
}
