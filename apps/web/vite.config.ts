import { analytics, seo } from "@ghurki-cricket/vite-plugins";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vite";

import { sharedBuildConfig, sharedServerConfig } from "./vite.shared.ts";

export default defineConfig(({ command }) => {
	const isWebBuild = command === "build";

	return {
		define: {
			__IS_DESKTOP__: isWebBuild ? "false" : "null",
		},
		server: sharedServerConfig,
		resolve: {
			tsconfigPaths: true,
			alias: isWebBuild
				? [
						{
							find: /^@\/lib\/desktop$/,
							replacement: path.resolve(import.meta.dirname, "src/lib/desktop/web.ts"),
						},
					]
				: undefined,
		},
		build: {
			...sharedBuildConfig,
			outDir: "dist/web",
		},
		plugins: [
			tailwindcss(),
			tanstackRouter({ target: "react", autoCodeSplitting: true }),
			react(),
			seo(),
			analytics({ id: "G-M5LYMCJYDX" }),
		],
	};
});
