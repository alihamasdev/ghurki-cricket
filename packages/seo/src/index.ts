import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Plugin } from "vite";

const SITE_NAME = "Ghurki Cricket";
const SITE_ORIGIN = "https://stats.alihamas.pk";
const DEFAULT_DESCRIPTION = "Comprehensive cricket stats, match scoring, and player management for Ghurki Cricket.";

const ROUTE_PATTERN = /createFileRoute\(\s*["']([^"']+)["']\s*\)/;
const SEO_PATTERN = /seo\(\s*["']([^"']+)["'](?:\s*,\s*["']([^"']+)["'])?\s*\)/;

type RouteMeta = {
	routePath: string;
	title: string;
	description: string;
};

function escapeHtml(value: string): string {
	return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function normalizeRoutePath(rawPath: string): string | null {
	const cleaned = rawPath
		.split("/")
		.filter((segment) => segment.length > 0 && !segment.startsWith("_"))
		.join("/");

	if (!cleaned || cleaned.includes("$")) {
		return null;
	}

	return `/${cleaned}`;
}

async function collectTsxFiles(dir: string): Promise<string[]> {
	const entries = await readdir(dir, { withFileTypes: true });
	const files: string[] = [];

	for (const entry of entries) {
		const fullPath = path.join(dir, entry.name);

		if (entry.isDirectory()) {
			files.push(...(await collectTsxFiles(fullPath)));
		} else if (entry.isFile() && entry.name.endsWith(".tsx")) {
			files.push(fullPath);
		}
	}

	return files;
}

async function extractRouteMeta(routesDir: string): Promise<RouteMeta[]> {
	const files = await collectTsxFiles(routesDir);
	const results: RouteMeta[] = [];

	for (const file of files) {
		const source = await readFile(file, "utf8");
		const routeMatch = ROUTE_PATTERN.exec(source);
		const seoMatch = SEO_PATTERN.exec(source);

		if (!routeMatch?.[1] || !seoMatch?.[1]) {
			continue;
		}

		const routePath = normalizeRoutePath(routeMatch[1]);

		if (!routePath) {
			continue;
		}

		results.push({
			routePath,
			title: seoMatch[1].trim(),
			description: seoMatch[2]?.trim() || DEFAULT_DESCRIPTION,
		});
	}

	return results;
}

function injectRouteMeta(templateHtml: string, meta: RouteMeta): string {
	const fullTitle = meta.title.includes(SITE_NAME) ? meta.title : `${meta.title} | ${SITE_NAME}`;
	const pageUrl = `${SITE_ORIGIN}${meta.routePath}`;
	const ogImageUrl = `${SITE_ORIGIN}/api/og?title=${encodeURIComponent(meta.title)}&description=${encodeURIComponent(meta.description)}`;

	const escapedFullTitle = escapeHtml(fullTitle);
	const escapedDesc = escapeHtml(meta.description);
	const escapedPageUrl = escapeHtml(pageUrl);
	const escapedOgImage = escapeHtml(ogImageUrl);

	return templateHtml
		.replace(/<title>[^<]*<\/title>/, `<title>${escapedFullTitle}</title>`)
		.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/, `<meta name="description" content="${escapedDesc}" />`)
		.replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${escapedFullTitle}" />`)
		.replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${escapedDesc}" />`)
		.replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${escapedPageUrl}" />`)
		.replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${escapedOgImage}" />`)
		.replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${escapedFullTitle}" />`)
		.replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${escapedDesc}" />`)
		.replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/, `<meta name="twitter:image" content="${escapedOgImage}" />`)
		.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${escapedPageUrl}" />`);
}

export function seo(): Plugin {
	let rootDir = "";
	let outDir = "dist";

	return {
		name: "seo",
		apply: "build",
		configResolved(config) {
			rootDir = config.root;
			outDir = config.build.outDir;
		},
		async closeBundle() {
			const distDir = path.resolve(rootDir, outDir);
			const routesDir = path.resolve(rootDir, "src/routes");
			const templateHtml = await readFile(path.join(distDir, "index.html"), "utf8");
			const routes = await extractRouteMeta(routesDir);

			await Promise.all(
				routes.map(async (route) => {
					const html = injectRouteMeta(templateHtml, route);
					const targetDir = path.join(distDir, route.routePath.slice(1));
					await mkdir(targetDir, { recursive: true });
					await writeFile(path.join(targetDir, "index.html"), html, "utf8");
				}),
			);
		},
	};
}
