/**
 * Headless macOS DMG Customizer (`scripts/customize-dmg.ts`)
 *
 * Runs automatically as Electrobun's `postPackage` hook on macOS builds.
 * Replaces Electrobun's plain default DMG with a styled HFS+ installer DMG containing:
 * - The unpacked `Ghurki Cricket.app` bundle (no extra first-launch setup popup)
 * - An `Applications` folder shortcut for drag-and-drop installation
 * - The custom background artwork (`assets/dmg-background.png`) inside `.background/`
 * - A pre-computed `.DS_Store` layout generated in pure TypeScript (no Finder or AppleScript needed)
 */

import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { buildDmgDsStore } from "./ds-store";

const DESKTOP_DIR = resolve(import.meta.dirname, "..");
const ARTIFACTS_DIR = join(DESKTOP_DIR, "artifacts");
const BUILD_DIR = join(DESKTOP_DIR, "build");
const BACKGROUND_IMAGE = join(DESKTOP_DIR, "assets", "dmg-background.png");
const VOLUME_NAME = "Ghurki Cricket";
const APP_NAME = "Ghurki Cricket.app";

const DMG_CREATE_RETRIES = 3;
const DMG_RETRY_DELAY_MS = 2000;

/** Blocks synchronously for `ms` milliseconds between retries. */
const sleep = (ms: number): void => {
	Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
};

/** Executes a CLI command synchronously and throws a descriptive error if it fails. */
const runCommand = (command: string, args: string[], label: string): void => {
	const result = spawnSync(command, args, { encoding: "utf8" });

	if (result.error) {
		throw new Error(`${label} failed: ${result.error.message}`);
	}

	if (result.status !== 0) {
		throw new Error(`${label} exited with ${result.status}: ${result.stderr || result.stdout}`);
	}
};

/** Locates the unpacked `.app` bundle emitted by `bundleMode: "expanded"` in `apps/desktop/build/`. */
const findExpandedAppBundle = (): string | null => {
	if (!existsSync(BUILD_DIR)) {
		return null;
	}

	const stableDir = readdirSync(BUILD_DIR).find((entry) => entry.startsWith("stable-macos-"));

	if (!stableDir) {
		return null;
	}

	const candidate = join(BUILD_DIR, stableDir, APP_NAME);
	const frameworksDir = join(candidate, "Contents", "Frameworks");

	return existsSync(frameworksDir) ? candidate : null;
};

/** Stages the app bundle, background image, Applications symlink, and `.DS_Store`, then builds the final compressed DMG. */
(function customizeDmg() {
	if (process.platform !== "darwin") {
		return;
	}

	if (!existsSync(ARTIFACTS_DIR) || !existsSync(BACKGROUND_IMAGE)) {
		return;
	}

	const artifacts = readdirSync(ARTIFACTS_DIR);
	const dmgFile = artifacts.find((entry) => entry.endsWith(".dmg"));
	const appArchiveFile = artifacts.find((entry) => entry.endsWith(".app.tar.zst"));

	if (!dmgFile) {
		return;
	}

	const dmgPath = join(ARTIFACTS_DIR, dmgFile);
	const expandedAppPath = findExpandedAppBundle();

	if (!expandedAppPath && !appArchiveFile) {
		return;
	}

	const workDir = join(tmpdir(), `ghurki-dmg-${Date.now()}`);
	const stageDir = join(workDir, "stage");
	const finalDmgPath = join(workDir, "final.dmg");

	mkdirSync(stageDir, { recursive: true });

	try {
		if (expandedAppPath) {
			runCommand("ditto", [expandedAppPath, join(stageDir, APP_NAME)], "Copy expanded app bundle");
		} else if (appArchiveFile) {
			runCommand("tar", ["--zstd", "-xf", join(ARTIFACTS_DIR, appArchiveFile), "-C", stageDir], "Extract unpacked app bundle");
		}

		if (!existsSync(join(stageDir, APP_NAME))) {
			throw new Error(`Expected ${APP_NAME} in DMG staging folder`);
		}

		const backgroundDir = join(stageDir, ".background");
		mkdirSync(backgroundDir, { recursive: true });
		copyFileSync(BACKGROUND_IMAGE, join(backgroundDir, "background.png"));
		symlinkSync("/Applications", join(stageDir, "Applications"));

		const dsStoreBuffer = buildDmgDsStore({
			volumeName: VOLUME_NAME,
			backgroundFolder: ".background",
			backgroundFile: "background.png",
			windowX: 200,
			windowY: 120,
			windowWidth: 660,
			windowHeight: 400,
			iconSize: 128,
			textSize: 13,
			items: [
				{ name: APP_NAME, x: 180, y: 200 },
				{ name: "Applications", x: 480, y: 200 },
			],
		});

		const dsStorePath = join(stageDir, ".DS_Store");
		writeFileSync(dsStorePath, dsStoreBuffer);
		chmodSync(dsStorePath, 0o444);

		for (let attempt = 1; attempt <= DMG_CREATE_RETRIES; attempt++) {
			rmSync(finalDmgPath, { force: true });

			try {
				runCommand(
					"hdiutil",
					[
						"create",
						"-srcfolder",
						stageDir,
						"-volname",
						VOLUME_NAME,
						"-fs",
						"HFS+",
						"-format",
						"UDZO",
						"-imagekey",
						"zlib-level=9",
						"-ov",
						finalDmgPath,
					],
					"Create compressed HFS+ DMG",
				);
				break;
			} catch (error) {
				const isResourceBusy = error instanceof Error && error.message.includes("Resource busy");

				if (!isResourceBusy || attempt === DMG_CREATE_RETRIES) {
					throw error;
				}

				console.warn(`hdiutil reported Resource busy (attempt ${attempt}/${DMG_CREATE_RETRIES}); retrying...`);
				sleep(DMG_RETRY_DELAY_MS);
			}
		}

		renameSync(finalDmgPath, dmgPath);
		console.log(`Customized macOS DMG layout (headless): ${dmgPath}`);
	} finally {
		rmSync(workDir, { recursive: true, force: true });
	}
})();
