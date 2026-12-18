/**
 * Over-The-Air (OTA) Auto-Updater Controller (`src/bun/updater.ts`)
 *
 * Wraps Electrobun's built-in `Updater` module (which checks `release.baseUrl` on GitHub Releases
 * for newer `stable-<os>-<arch>-update.json` metadata and downloads delta patches or `.tar.zst` bundles)
 * and keeps the React UI (`DesktopUpdateButton` in the sidebar footer) synchronized via
 * `window.__electrobunUpdateState` and `desktop-update-state` custom DOM events.
 */

import { Updater } from "electrobun/main";

type DesktopUpdateState = {
	status: "idle" | "checking" | "available" | "downloading" | "ready" | "applying" | "up-to-date" | "error";
	currentVersion: string;
	availableVersion: string | null;
	progress: number | null;
	error: string | null;
};

export type DesktopUpdater = {
	sync: () => void;
	onDomReady: () => void;
	check: (silent: boolean) => Promise<void>;
	download: () => Promise<void>;
	apply: () => Promise<void>;
};

type CreateDesktopUpdaterOptions = {
	isDev: boolean;
	executeJavascript: (script: string) => void;
};

/**
 * Creates the desktop updater state machine and binds Electrobun's native download/apply
 * progress events so the webview sidebar button always reflects live update progress.
 */
export async function createDesktopUpdater({ isDev, executeJavascript }: CreateDesktopUpdaterOptions): Promise<DesktopUpdater> {
	const currentVersion = await Updater.localInfo.version();

	let updateState: DesktopUpdateState = {
		status: "idle",
		currentVersion,
		availableVersion: null,
		progress: null,
		error: null,
	};

	let upToDateTimer: ReturnType<typeof setTimeout> | undefined;
	let didInitialUpdateCheck = false;

	/** Pushes the current update state snapshot into the webview window. */
	const sync = () => {
		const serialized = JSON.stringify(updateState);
		executeJavascript(
			`window.__electrobunUpdateState = ${serialized}; window.dispatchEvent(new CustomEvent("desktop-update-state", { detail: ${serialized} }));`,
		);
	};

	/** Merges partial state updates, cancels any stale "up-to-date" timer, and notifies the UI. */
	const setUpdateState = (patch: Partial<DesktopUpdateState>) => {
		if (upToDateTimer && patch.status && patch.status !== "up-to-date") {
			clearTimeout(upToDateTimer);
			upToDateTimer = undefined;
		}

		updateState = { ...updateState, ...patch };
		sync();
	};

	/** Automatically hides the temporary "Up to date" message after 4 seconds. */
	const scheduleUpToDateReset = () => {
		if (upToDateTimer) {
			clearTimeout(upToDateTimer);
		}

		upToDateTimer = setTimeout(() => {
			upToDateTimer = undefined;

			if (updateState.status === "up-to-date") {
				setUpdateState({ status: "idle" });
			}
		}, 4000);
	};

	if (!isDev) {
		Updater.onStatusChange((entry) => {
			switch (entry.status) {
				case "download-starting":
				case "checking-local-tar":
				case "fetching-patch":
				case "downloading-patch":
				case "applying-patch":
				case "downloading-full-bundle":
				case "downloading":
				case "download-progress":
				case "decompressing": {
					const rawProgress = entry.details?.progress;

					const nextProgress =
						rawProgress !== undefined && Number.isFinite(rawProgress)
							? Math.max(0, Math.min(100, Math.round(rawProgress)))
							: updateState.progress;

					setUpdateState({ status: "downloading", progress: nextProgress, error: null });
					break;
				}

				case "download-complete":
					setUpdateState({ status: "ready", progress: 100, error: null });
					break;
				case "applying":
				case "extracting":
				case "replacing-app":
				case "launching-new-version":
					setUpdateState({ status: "applying", error: null });
					break;
			}
		});
	}

	/**
	 * Checks GitHub Releases for a newer version.
	 * When `silent` is true (automatic startup check), network/404 errors stay hidden.
	 * When `silent` is false (manual menu click), progress and "Up to date" feedback are shown.
	 */
	const check = async (silent: boolean): Promise<void> => {
		if (updateState.status === "downloading" || updateState.status === "applying" || updateState.status === "ready") {
			return;
		}

		if (isDev) {
			if (!silent) {
				setUpdateState({ status: "up-to-date", error: null });
				scheduleUpToDateReset();
			}

			return;
		}

		if (!silent) {
			setUpdateState({ status: "checking", error: null });
		}

		try {
			const info = await Updater.checkForUpdate();

			if (info.error) {
				if (!silent) {
					setUpdateState({ status: "error", error: info.error });
				}

				return;
			}

			if (info.updateReady) {
				setUpdateState({
					status: "ready",
					availableVersion: info.version || updateState.availableVersion,
					progress: 100,
					error: null,
				});

				return;
			}

			if (info.updateAvailable) {
				setUpdateState({
					status: "available",
					availableVersion: info.version || null,
					progress: null,
					error: null,
				});

				return;
			}

			if (silent) {
				setUpdateState({ status: "idle", error: null });
			} else {
				setUpdateState({ status: "up-to-date", error: null });
				scheduleUpToDateReset();
			}
		} catch (error) {
			if (!silent) {
				setUpdateState({
					status: "error",
					error: error instanceof Error ? error.message : "Failed to check for updates",
				});
			}
		}
	};

	/** Downloads and prepares the available update archive in the background. */
	const download = async (): Promise<void> => {
		if (isDev || updateState.status === "downloading" || updateState.status === "applying") {
			return;
		}

		setUpdateState({ status: "downloading", progress: 0, error: null });

		try {
			await Updater.downloadUpdate();
			const info = Updater.updateInfo();

			if (info.error) {
				setUpdateState({ status: "error", error: info.error });

				return;
			}

			setUpdateState({
				status: "ready",
				availableVersion: info.version || updateState.availableVersion,
				progress: 100,
				error: null,
			});
		} catch (error) {
			setUpdateState({
				status: "error",
				error: error instanceof Error ? error.message : "Failed to download update",
			});
		}
	};

	/** Replaces the installed app bundle with the downloaded update and relaunches the app. */
	const apply = async (): Promise<void> => {
		if (isDev || updateState.status === "applying") {
			return;
		}

		setUpdateState({ status: "applying", error: null });

		try {
			await Updater.applyUpdate();
		} catch (error) {
			setUpdateState({
				status: "error",
				error: error instanceof Error ? error.message : "Failed to apply update",
			});
		}
	};

	/** Seeds update state whenever the webview finishes loading and runs one silent check on startup. */
	const onDomReady = () => {
		sync();

		if (!isDev && !didInitialUpdateCheck) {
			didInitialUpdateCheck = true;
			setTimeout(() => {
				void check(true);
			}, 1500);
		}
	};

	return { sync, onDomReady, check, download, apply };
}
