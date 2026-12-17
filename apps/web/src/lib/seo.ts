import { env } from "@ghurki-cricket/env/web";

function getOgBaseUrl(): string {
	if (env.VITE_SERVER_URL.startsWith("http://") || env.VITE_SERVER_URL.startsWith("https://")) {
		return env.VITE_SERVER_URL;
	}

	if (typeof window !== "undefined") {
		return `${window.location.origin}${env.VITE_SERVER_URL}`;
	}

	return `https://stats.alihamas.pk${env.VITE_SERVER_URL}`;
}

export function seo(title?: string, description?: string) {
	const siteName = "Ghurki Cricket";
	const defaultDescription = "Comprehensive cricket stats, match scoring, and player management for Ghurki Cricket.";
	const fullTitle = title?.trim() ? (title.includes(siteName) ? title.trim() : `${title.trim()} | ${siteName}`) : siteName;

	if (__IS_DESKTOP__ === true) {
		return {
			meta: [{ title: fullTitle }],
		};
	}

	const desc = description?.trim() || defaultDescription;

	const imageTitle = title?.trim() || siteName;
	const ogImageUrl = `${getOgBaseUrl()}/og?title=${encodeURIComponent(imageTitle)}&description=${encodeURIComponent(desc)}`;

	return {
		meta: [
			{ title: fullTitle },
			{ name: "description", content: desc },
			{ property: "og:site_name", content: siteName },
			{ property: "og:type", content: "website" },
			{ property: "og:title", content: fullTitle },
			{ property: "og:description", content: desc },
			{ property: "og:image", content: ogImageUrl },
			{ name: "twitter:card", content: "summary_large_image" },
			{ name: "twitter:title", content: fullTitle },
			{ name: "twitter:description", content: desc },
			{ name: "twitter:image", content: ogImageUrl },
		],
	};
}
