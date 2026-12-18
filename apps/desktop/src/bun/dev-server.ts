/**
 * View URL & Dev Server Resolver (`src/bun/dev-server.ts`)
 *
 * Decides which URL the desktop window should load:
 * - `development`, it checks if the Vite dev server (`http://localhost:3000`) is running so you get instant Hot Module Replacement (HMR).
 * - `production`, it loads the static web assets packaged inside the desktop app via Electrobun's internal `views://` protocol.
 */

const DEV_SERVER_PORT = 3000;
const DEV_SERVER_URL = `http://localhost:${DEV_SERVER_PORT}`;
const DEV_SERVER_RETRIES = 10;
const DEV_SERVER_RETRY_DELAY_MS = 250;

/**
 * Polls `http://localhost:3000` briefly on startup so the desktop window waits
 * for Vite to finish booting when launched together via Turborepo.
 */
const isDevServerReady = async (): Promise<boolean> => {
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
};

/**
 * Returns the live Vite dev server URL in dev mode (when reachable), or falls back
 * to the bundled `views://ghurki-cricket/index.html` entrypoint for packaged builds.
 */
export async function getMainViewUrl(isDev: boolean): Promise<string> {
	if (isDev) {
		if (await isDevServerReady()) {
			console.log(`HMR enabled: Using web dev server at ${DEV_SERVER_URL}`);

			return DEV_SERVER_URL;
		}

		console.log("Web dev server not running. Run dev:hmr for live reload.");
	}

	return "views://ghurki-cricket/index.html";
}
