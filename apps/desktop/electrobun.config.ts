import type { ElectrobunConfig } from "electrobun";

import { version } from "./package.json";

const webBuildDir = "../web/dist/desktop";

const chromiumFlags = {
	"disable-features": "LocalNetworkAccessChecks",
	"disable-gpu": false,
};

export default {
	app: {
		name: "Ghurki Cricket",
		identifier: "pk.alihamas.stats.desktop",
		urlSchemes: ["ghurki-cricket"],
		version,
	},
	release: {
		baseUrl: "https://github.com/alihamasdev/ghurki-cricket/releases/latest/download",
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
			bundleCEF: true,
			defaultRenderer: "cef",
			chromiumFlags,
			icons: "assets/AppIcon.icon",
		},
		win: {
			bundleCEF: false,
			defaultRenderer: "native",
			icon: "assets/icon.ico",
		},
	},
} satisfies ElectrobunConfig;
