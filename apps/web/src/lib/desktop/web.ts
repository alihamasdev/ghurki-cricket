export const DESKTOP_AUTH_REDIRECT_URL = "";
export const DESKTOP_AUTH_CALLBACK_EVENT = "";

export type DesktopUpdateState = {
	status: "idle" | "checking" | "available" | "downloading" | "ready" | "applying" | "up-to-date" | "error";
	currentVersion: string;
	availableVersion: string | null;
	progress: number | null;
	error: string | null;
};

const DEFAULT_DESKTOP_UPDATE_STATE: DesktopUpdateState = {
	status: "idle",
	currentVersion: "",
	availableVersion: null,
	progress: null,
	error: null,
};

export const isDesktopApp = (_platform?: "macos" | "windows") => false;

export const openExternalUrl = (_url: string) => false;

export const checkForDesktopUpdates = () => false;

export const downloadDesktopUpdate = () => false;

export const applyDesktopUpdate = () => false;

export const useIsDesktopFullScreen = () => false;

export const useDesktopUpdateState = () => DEFAULT_DESKTOP_UPDATE_STATE;
