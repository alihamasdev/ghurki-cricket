import { useSyncExternalStore } from "react";

const DESKTOP_UPDATE_STATE_EVENT = "desktop-update-state";
const DESKTOP_FULLSCREEN_CHANGE_EVENT = "desktop-fullscreen-change";

export const DESKTOP_AUTH_REDIRECT_URL = "ghurki-cricket://auth/callback";
export const DESKTOP_AUTH_CALLBACK_EVENT = "desktop-auth-callback";

export type DesktopUpdateState = {
	status: "idle" | "checking" | "available" | "downloading" | "ready" | "applying" | "up-to-date" | "error";
	currentVersion: string;
	availableVersion: string | null;
	progress: number | null;
	error: string | null;
};

type ElectrobunHostMessage =
	| { type: "open-external"; url: string }
	| { type: "check-for-updates" }
	| { type: "download-update" }
	| { type: "apply-update" };

type ElectrobunWindow = Window & {
	__electrobun?: object;
	__electrobunPlatform?: string;
	__electrobunFullScreen?: boolean;
	__electrobunUpdateState?: DesktopUpdateState;
	__electrobunSendToHost?: (message: ElectrobunHostMessage) => void;
};

const DEFAULT_DESKTOP_UPDATE_STATE: DesktopUpdateState = {
	status: "idle",
	currentVersion: "",
	availableVersion: null,
	progress: null,
	error: null,
};

const getElectrobunWindow = (): ElectrobunWindow | null => {
	if (typeof window === "undefined") {
		return null;
	}

	const win: ElectrobunWindow = window;

	return win.__electrobun ? win : null;
};

const sendHostMessage = (message: ElectrobunHostMessage): boolean => {
	const sendToHost = getElectrobunWindow()?.__electrobunSendToHost;

	if (!sendToHost) {
		return false;
	}

	sendToHost(message);

	return true;
};

export function isDesktopApp(platform?: "macos" | "windows"): boolean {
	const win = getElectrobunWindow();

	if (!win) {
		return false;
	}

	if (!platform) {
		return true;
	}

	switch (platform) {
		case "macos":
			return win.__electrobunPlatform === "macos";
		case "windows":
			return win.__electrobunPlatform === "windows";
	}
}

export function openExternalUrl(url: string): boolean {
	return sendHostMessage({ type: "open-external", url });
}

export function checkForDesktopUpdates(): boolean {
	return sendHostMessage({ type: "check-for-updates" });
}

export function downloadDesktopUpdate(): boolean {
	return sendHostMessage({ type: "download-update" });
}

export function applyDesktopUpdate(): boolean {
	return sendHostMessage({ type: "apply-update" });
}

export function useIsDesktopFullScreen(): boolean {
	return useSyncExternalStore(
		(onChange: () => void) => {
			window.addEventListener(DESKTOP_FULLSCREEN_CHANGE_EVENT, onChange);

			return () => window.removeEventListener(DESKTOP_FULLSCREEN_CHANGE_EVENT, onChange);
		},
		() => Boolean(getElectrobunWindow()?.__electrobunFullScreen),
		() => false,
	);
}

export function useDesktopUpdateState(): DesktopUpdateState {
	return useSyncExternalStore(
		(onChange: () => void) => {
			window.addEventListener(DESKTOP_UPDATE_STATE_EVENT, onChange);

			return () => window.removeEventListener(DESKTOP_UPDATE_STATE_EVENT, onChange);
		},
		() => getElectrobunWindow()?.__electrobunUpdateState ?? DEFAULT_DESKTOP_UPDATE_STATE,
		() => DEFAULT_DESKTOP_UPDATE_STATE,
	);
}
