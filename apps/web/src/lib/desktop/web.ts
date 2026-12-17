export const DESKTOP_AUTH_REDIRECT_URL = "";
export const DESKTOP_AUTH_CALLBACK_EVENT = "";

export type DesktopPlatform = "mac" | "windows";

export type ElectrobunHostMessage = {
	type: "open-external";
	url: string;
};

export const isDesktopApp = (_platform?: DesktopPlatform): boolean => false;

export const openExternalUrl = (_url: string): boolean => false;

export const useIsDesktopFullScreen = (): boolean => false;
