import type { Plugin } from "vite";

export type AnalyticsOptions = {
	id: string;
};

export function analytics({ id }: AnalyticsOptions): Plugin {
	return {
		name: "analytics",
		apply: "build",
		transformIndexHtml() {
			return [
				{
					tag: "script",
					injectTo: "head",
					attrs: { async: true, src: `https://www.googletagmanager.com/gtag/js?id=${id}` },
				},
				{
					tag: "script",
					injectTo: "head",
					children: [
						"window.dataLayer = window.dataLayer || [];",
						"function gtag(){dataLayer.push(arguments);}",
						'gtag("js", new Date());',
						`gtag("config", ${JSON.stringify(id)});`,
					].join("\n"),
				},
			];
		},
	};
}
