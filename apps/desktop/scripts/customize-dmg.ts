import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";

const DESKTOP_DIR = resolve(import.meta.dirname, "..");
const ARTIFACTS_DIR = join(DESKTOP_DIR, "artifacts");
const BACKGROUND_IMAGE = join(DESKTOP_DIR, "assets", "dmg-background.png");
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

function main() {
	if (process.platform !== "darwin") {
		return;
	}

	if (!existsSync(ARTIFACTS_DIR) || !existsSync(BACKGROUND_IMAGE)) {
		return;
	}

	const dmgFile = readdirSync(ARTIFACTS_DIR).find((entry) => entry.endsWith(".dmg"));

	if (!dmgFile) {
		return;
	}

	const dmgPath = join(ARTIFACTS_DIR, dmgFile);
	const workDir = join(tmpdir(), `ghurki-dmg-${Date.now()}`);
	const rwDmgPath = join(workDir, "rw.dmg");
	const finalDmgPath = join(workDir, "final.dmg");

	mkdirSync(workDir, { recursive: true });

	let attachedDevice = "";

	try {
		runCommand("hdiutil", ["convert", dmgPath, "-format", "UDRW", "-o", rwDmgPath], "Convert DMG to read-write");

		const attachOutput = runCommand("hdiutil", ["attach", "-readwrite", "-noverify", "-noautoopen", rwDmgPath], "Attach DMG");
		const volumeLine = attachOutput.split("\n").find((line) => line.includes("/Volumes/"));

		if (!volumeLine) {
			throw new Error(`Could not determine mount point from hdiutil output:\n${attachOutput}`);
		}

		attachedDevice = volumeLine.trim().split(/\s+/)[0] ?? "";
		const mountPoint = volumeLine.slice(volumeLine.indexOf("/Volumes/")).trim();
		const volumeName = basename(mountPoint);

		const backgroundDir = join(mountPoint, ".background");
		mkdirSync(backgroundDir, { recursive: true });
		copyFileSync(BACKGROUND_IMAGE, join(backgroundDir, "background.png"));

		const applicationsLink = join(mountPoint, "Applications");

		if (!existsSync(applicationsLink)) {
			symlinkSync("/Applications", applicationsLink);
		}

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
			`    set background picture of viewOptions to file ".background:background.png"`,
			`    set position of item "${APP_NAME}" of container window to {180, 200}`,
			`    set position of item "Applications" of container window to {480, 200}`,
			`    update without registering applications`,
			`    delay 1`,
			`    close`,
			`  end tell`,
			`end tell`,
		].join("\n");

		runCommand("osascript", ["-e", appleScript], "Configure Finder DMG layout");
		runCommand("sync", [], "Flush DMG writes");
		runCommand("hdiutil", ["detach", attachedDevice, "-quiet"], "Detach DMG");
		attachedDevice = "";

		runCommand("hdiutil", ["convert", rwDmgPath, "-format", "UDZO", "-imagekey", "zlib-level=9", "-o", finalDmgPath], "Compress DMG");
		renameSync(finalDmgPath, dmgPath);
		console.log(`Customized macOS DMG layout: ${dmgPath}`);
	} finally {
		if (attachedDevice) {
			spawnSync("hdiutil", ["detach", attachedDevice, "-force", "-quiet"]);
		}

		rmSync(workDir, { recursive: true, force: true });
	}
}

main();
