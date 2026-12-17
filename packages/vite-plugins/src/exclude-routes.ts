import { readFile } from "node:fs/promises";
import type { Plugin } from "vite";

const ROUTE_FILE_PATTERN = /[\\/]src[\\/]routes[\\/].*\.tsx$/;
const ROUTE_ID_PATTERN = /createFileRoute\(\s*["']([^"']+)["']\s*\)/;

export type ExcludeRoutesOptions<TRoute extends string = string> = {
	routes: readonly TRoute[];
	redirectTo?: TRoute;
};

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeRoutePath(rawPath: string): string {
	const cleaned = rawPath
		.split("/")
		.filter((segment) => segment.length > 0 && !segment.startsWith("_"))
		.join("/");

	return cleaned ? `/${cleaned}` : "/";
}

/**
 * Replaces excluded TanStack Router routes with minimal redirect stubs and fails
 * the build if any unguarded `<Link to="...">` or `navigate({ to: "..." })`
 * still references an excluded route after dead-code elimination.
 */
export function excludeRoutes<TRoute extends string = string>({ routes, redirectTo }: ExcludeRoutesOptions<TRoute>): Plugin {
	const targetRedirect: string = redirectTo ?? "/";
	const excludedSet = new Set<string>(routes);

	const linkPatterns = routes.map((route) => ({
		route,
		pattern: new RegExp(`\\bto\\s*:\\s*["'\`]${escapeRegExp(route)}["'\`]`),
	}));

	return {
		name: "exclude-routes",
		enforce: "pre",
		async load(id) {
			const cleanId = id.split("?")[0];

			if (!cleanId || !ROUTE_FILE_PATTERN.test(cleanId)) {
				return null;
			}

			const source = await readFile(cleanId, "utf8");
			const routeMatch = ROUTE_ID_PATTERN.exec(source);

			if (!routeMatch?.[1]) {
				return null;
			}

			const rawId = routeMatch[1];
			const normalizedPath = normalizeRoutePath(rawId);

			if (!excludedSet.has(normalizedPath) && !excludedSet.has(rawId)) {
				return null;
			}

			return [
				'import { createFileRoute, redirect } from "@tanstack/react-router";',
				`export const Route = createFileRoute(${JSON.stringify(rawId)})({`,
				`	beforeLoad: () => { throw redirect({ to: ${JSON.stringify(targetRedirect)} }); },`,
				"});",
			].join("\n");
		},
		generateBundle(_, bundle) {
			const leaked: string[] = [];

			for (const output of Object.values(bundle)) {
				if (output.type !== "chunk") {
					continue;
				}

				for (const { route, pattern } of linkPatterns) {
					if (pattern.test(output.code)) {
						leaked.push(`"${route}" in ${output.fileName}`);
					}
				}
			}

			if (leaked.length > 0) {
				this.error(
					`Excluded route(s) are still referenced in navigation links: ${leaked.join(", ")}. Guard them with __IS_DESKTOP__ !== true.`,
				);
			}
		},
	};
}
