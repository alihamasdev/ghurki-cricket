import { excludeRoutes, stripFiles } from "@ghurki-cricket/vite-plugins";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import type { FileRoutesByTo } from "./src/routeTree.gen.ts";
import { sharedBuildConfig } from "./vite.shared.ts";

const excludedRoutes: Array<keyof FileRoutesByTo> = ["/privacy-policy", "/terms-of-service"];

export default defineConfig({
	define: {
		__IS_DESKTOP__: "true",
	},
	resolve: {
		tsconfigPaths: true,
	},
	build: {
		...sharedBuildConfig,
		outDir: "dist/desktop",
	},
	plugins: [
		excludeRoutes({ routes: excludedRoutes }),
		tailwindcss(),
		tanstackRouter({
			target: "react",
			autoCodeSplitting: true,
			enableRouteGeneration: false,
		}),
		react(),
		stripFiles(["robots.txt", "sitemap.xml"]),
	],
});
