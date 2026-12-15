export const DESKTOP_AUTH_REDIRECT_URL = "ghurki-cricket://auth/callback";
export const DESKTOP_AUTH_CALLBACK_EVENT = "desktop-auth-callback";

export type ElectrobunHostMessage = {
	type: "open-external";
	url: string;
};

type ElectrobunWindow = Window & {
	__electrobun?: object;
	__electrobunPlatform?: string;
	__electrobunSendToHost?: (message: ElectrobunHostMessage) => void;
};

const getElectrobunWindow = (): ElectrobunWindow | null => {
	if (typeof window === "undefined") {
		return null;
	}

	const win: ElectrobunWindow = window;

	return win.__electrobun ? win : null;
};

export const isDesktopApp = (): boolean => {
	return getElectrobunWindow() !== null;
};

export const isMacDesktop = (): boolean => {
	return getElectrobunWindow()?.__electrobunPlatform === "macos";
};

export const openExternalUrl = (url: string): boolean => {
	const sendToHost = getElectrobunWindow()?.__electrobunSendToHost;

	if (!sendToHost) {
		return false;
	}

	sendToHost({ type: "open-external", url });

	return true;
};
