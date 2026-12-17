import type { ElectrobunConfig } from "electrobun";

const webBuildDir = "../web/dist/desktop";

const chromiumFlags = {
	"disable-features": "LocalNetworkAccessChecks",
};

export default {
	app: {
		name: "Ghurki Cricket",
		identifier: "pk.alihamas.stats.desktop",
		version: "0.0.1",
		urlSchemes: ["ghurki-cricket"],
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
			bundleCEF: true,
			defaultRenderer: "cef",
			chromiumFlags,
			icons: "assets/AppIcon.icon",
		},
		linux: {
			bundleCEF: true,
			defaultRenderer: "cef",
			chromiumFlags,
			icon: "assets/icon.png",
		},
		win: {
			bundleCEF: true,
			defaultRenderer: "cef",
			chromiumFlags,
			icon: "assets/icon.png",
		},
	},
} satisfies ElectrobunConfig;
