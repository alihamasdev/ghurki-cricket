import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";

const DESKTOP_DIR = resolve(import.meta.dirname, "..");
const ARTIFACTS_DIR = join(DESKTOP_DIR, "artifacts");
const BACKGROUND_IMAGE = join(DESKTOP_DIR, "assets", "dmg-background.png");
const VOLUME_NAME = "Ghurki Cricket";
const APP_NAME = "Ghurki Cricket.app";

function runCommand(command: string, args: string[], label: string): string {
	const result = spawnSync(command, args, { encoding: "utf8" });

	if (result.error) {
		throw new Error(`${label} failed: ${result.error.message}`);
	}

	if (result.status !== 0) {
		throw new Error(`${label} exited with ${result.status}: ${result.stderr || result.stdout}`);
	}

	return result.stdout;
}

type AttachInfo = {
	device: string;
	mountPoint: string;
};

function parseAttachOutput(attachOutput: string): AttachInfo {
	const lines = attachOutput.split("\n");
	const volumeLine = lines.find((line) => line.includes("/Volumes/"));

	if (!volumeLine) {
		throw new Error(`Could not determine mount point from hdiutil output:\n${attachOutput}`);
	}

	const rootDeviceLine = lines.find((line) => line.trim().startsWith("/dev/disk"));
	const device = (rootDeviceLine ?? volumeLine).trim().split(/\s+/)[0] ?? "";
	const mountPoint = volumeLine.slice(volumeLine.indexOf("/Volumes/")).trim();

	return { device, mountPoint };
}

function sleep(ms: number) {
	Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function waitForDsStoreBackground(dsStorePath: string, timeoutMs = 5000): boolean {
	const deadline = Date.now() + timeoutMs;

	while (Date.now() < deadline) {
		if (existsSync(dsStorePath)) {
			const contents = readFileSync(dsStorePath);

			if (contents.includes("backgroundImageAlias")) {
				return true;
			}
		}

		sleep(250);
	}

	return false;
}

function main() {
	if (process.platform !== "darwin") {
		return;
	}

	if (!existsSync(ARTIFACTS_DIR) || !existsSync(BACKGROUND_IMAGE)) {
		return;
	}

	const artifacts = readdirSync(ARTIFACTS_DIR);
	const dmgFile = artifacts.find((entry) => entry.endsWith(".dmg"));
	const appArchiveFile = artifacts.find((entry) => entry.endsWith(".app.tar.zst"));

	if (!dmgFile || !appArchiveFile) {
		return;
	}

	const dmgPath = join(ARTIFACTS_DIR, dmgFile);
	const appArchivePath = join(ARTIFACTS_DIR, appArchiveFile);
	const workDir = join(tmpdir(), `ghurki-dmg-${Date.now()}`);
	const stageDir = join(workDir, "stage");
	const rwDmgPath = join(workDir, "rw.dmg");
	const finalDmgPath = join(workDir, "final.dmg");

	mkdirSync(stageDir, { recursive: true });

	let rwDevice = "";

	try {
		runCommand("tar", ["--zstd", "-xf", appArchivePath, "-C", stageDir], "Extract unpacked app bundle");

		if (!existsSync(join(stageDir, APP_NAME))) {
			throw new Error(`Expected ${APP_NAME} inside ${appArchivePath}`);
		}

		const backgroundDir = join(stageDir, ".background");
		mkdirSync(backgroundDir, { recursive: true });
		copyFileSync(BACKGROUND_IMAGE, join(backgroundDir, "background.png"));
		symlinkSync("/Applications", join(stageDir, "Applications"));

		runCommand(
			"hdiutil",
			["create", "-srcfolder", stageDir, "-volname", VOLUME_NAME, "-fs", "HFS+", "-format", "UDRW", "-ov", rwDmgPath],
			"Create HFS+ read-write DMG",
		);

		const rwAttach = runCommand("hdiutil", ["attach", "-readwrite", "-noverify", "-noautoopen", rwDmgPath], "Attach HFS+ DMG");
		const rwInfo = parseAttachOutput(rwAttach);
		rwDevice = rwInfo.device;
		const volumeName = basename(rwInfo.mountPoint);
		const backgroundPosixPath = join(rwInfo.mountPoint, ".background", "background.png");

		const appleScript = [
			`tell application "Finder"`,
			`  tell disk "${volumeName}"`,
			`    open`,
			`    set current view of container window to icon view`,
			`    set toolbar visible of container window to false`,
			`    set statusbar visible of container window to false`,
			`    set the bounds of container window to {200, 120, 860, 520}`,
			`    set viewOptions to the icon view options of container window`,
			`    set arrangement of viewOptions to not arranged`,
			`    set icon size of viewOptions to 128`,
			`    set text size of viewOptions to 13`,
			`    set background picture of viewOptions to (POSIX file "${backgroundPosixPath}" as alias)`,
			`    set position of item "${APP_NAME}" of container window to {180, 200}`,
			`    set position of item "Applications" of container window to {480, 200}`,
			`    update without registering applications`,
			`    delay 2`,
			`    close`,
			`  end tell`,
			`end tell`,
		].join("\n");

		runCommand("osascript", ["-e", appleScript], "Configure Finder DMG layout");

		const dsStorePath = join(rwInfo.mountPoint, ".DS_Store");
		const hasBackground = waitForDsStoreBackground(dsStorePath);

		if (hasBackground) {
			chmodSync(dsStorePath, 0o444);
		}

		runCommand("sync", [], "Flush DMG writes");
		sleep(500);
		runCommand("hdiutil", ["detach", rwDevice, "-quiet"], "Detach HFS+ DMG");
		rwDevice = "";

		if (!hasBackground) {
			throw new Error("Finder did not persist backgroundImageAlias into .DS_Store");
		}

		runCommand("hdiutil", ["convert", rwDmgPath, "-format", "UDZO", "-imagekey", "zlib-level=9", "-o", finalDmgPath], "Compress DMG");
		renameSync(finalDmgPath, dmgPath);
		console.log(`Customized macOS DMG layout: ${dmgPath}`);
	} finally {
		if (rwDevice) {
			spawnSync("hdiutil", ["detach", rwDevice, "-force", "-quiet"]);
		}

		rmSync(workDir, { recursive: true, force: true });
	}
}

main();
