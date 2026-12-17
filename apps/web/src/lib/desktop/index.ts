import { useSyncExternalStore } from "react";

export const DESKTOP_AUTH_REDIRECT_URL = "ghurki-cricket://auth/callback";
export const DESKTOP_AUTH_CALLBACK_EVENT = "desktop-auth-callback";
const DESKTOP_FULLSCREEN_CHANGE_EVENT = "desktop-fullscreen-change";

export type DesktopPlatform = "mac" | "windows";

export type ElectrobunHostMessage = {
	type: "open-external";
	url: string;
};

type ElectrobunWindow = Window & {
	__electrobun?: object;
	__electrobunPlatform?: string;
	__electrobunFullScreen?: boolean;
	__electrobunSendToHost?: (message: ElectrobunHostMessage) => void;
};

const getElectrobunWindow = (): ElectrobunWindow | null => {
	if (typeof window === "undefined") {
		return null;
	}

	const win: ElectrobunWindow = window;

	return win.__electrobun ? win : null;
};

export const isDesktopApp = (platform?: DesktopPlatform): boolean => {
	const win = getElectrobunWindow();

	if (!win) {
		return false;
	}

	if (!platform) {
		return true;
	}

	switch (platform) {
		case "mac":
			return win.__electrobunPlatform === "macos";
		case "windows":
			return win.__electrobunPlatform === "windows";
	}
};

export const openExternalUrl = (url: string): boolean => {
	const sendToHost = getElectrobunWindow()?.__electrobunSendToHost;

	if (!sendToHost) {
		return false;
	}

	sendToHost({ type: "open-external", url });

	return true;
};

const subscribeFullScreen = (onChange: () => void) => {
	window.addEventListener(DESKTOP_FULLSCREEN_CHANGE_EVENT, onChange);

	return () => window.removeEventListener(DESKTOP_FULLSCREEN_CHANGE_EVENT, onChange);
};

const getFullScreenSnapshot = () => {
	return Boolean(getElectrobunWindow()?.__electrobunFullScreen);
};

const getFullScreenServerSnapshot = () => false;

export const useIsDesktopFullScreen = () => {
	return useSyncExternalStore(subscribeFullScreen, getFullScreenSnapshot, getFullScreenServerSnapshot);
};
