import { rm } from "node:fs/promises";
import path from "node:path";
import type { Plugin } from "vite";

/**
 * Removes specified files (e.g. web-only public assets) from Vite's build output directory.
 */
export function stripFiles(files: string[]): Plugin {
	let rootDir = "";
	let outDir = "dist";

	return {
		name: "strip-files",
		apply: "build",
		configResolved(config) {
			rootDir = config.root;
			outDir = config.build.outDir;
		},
		async closeBundle() {
			const resolvedOutDir = path.resolve(rootDir, outDir);

			await Promise.all(files.map((file) => rm(path.join(resolvedOutDir, file), { force: true })));
		},
	};
}
