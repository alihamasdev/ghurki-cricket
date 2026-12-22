import type { ElectrobunConfig } from "electrobun";

import { version } from "./package.json";

const webBuildDir = "../web/dist/desktop";

export default {
	app: {
		name: "Ghurki Cricket",
		identifier: "pk.alihamas.stats.desktop",
		urlSchemes: ["ghurki-cricket"],
		version,
	},
	release: {
		baseUrl: "https://github.com/alihamasdev/ghurki-cricket/releases/latest/download",
		generatePatch: Boolean(process.env.CI),
	},
	runtime: {
		exitOnLastWindowClosed: true,
	},
	scripts: {
		postPackage: "scripts/customize-dmg.ts",
	},
	build: {
		mainProcess: "cottontail",
		cottontail: {
			entrypoint: "src/bun/index.ts",
		},
		copy: {
			[webBuildDir]: "views/ghurki-cricket",
		},
		watchIgnore: [`${webBuildDir}/**`],
		mac: {
			bundleMode: "expanded",
			bundleCEF: false,
			defaultRenderer: "native",
			icons: "assets/AppIcon.icon",
		},
	},
} satisfies ElectrobunConfig;
