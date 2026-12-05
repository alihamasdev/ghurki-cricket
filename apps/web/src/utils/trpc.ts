import { type AppRouter } from "@ghurki-cricket/api/router";
import { env } from "@ghurki-cricket/env/web";
import { QueryCache, QueryClient } from "@tanstack/react-query";
import { createTRPCClient, httpBatchStreamLink } from "@trpc/client";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";

import { getAccessToken } from "@/lib/auth";

function getServerUrl(url: string) {
	// SAFETY: globalThis may carry Node.js process environment variables during SSR or prerendering.
	const processEnv = (
		globalThis as {
			process?: { env?: Record<string, string | undefined> };
		}
	).process?.env;

	if (typeof window === "undefined" && processEnv?.SERVER_URL) {
		return processEnv.SERVER_URL.endsWith("/") ? processEnv.SERVER_URL.slice(0, -1) : processEnv.SERVER_URL;
	}

	const normalized = url.endsWith("/") ? url.slice(0, -1) : url;

	if (!normalized.startsWith("/")) {
		return normalized;
	}

	if (typeof window !== "undefined") {
		return `${window.location.origin}${normalized}`;
	}

	const vercelUrl =
		processEnv?.VERCEL_ENV === "production"
			? (processEnv?.VERCEL_PROJECT_PRODUCTION_URL ?? processEnv?.VERCEL_URL)
			: (processEnv?.VERCEL_URL ?? processEnv?.VERCEL_PROJECT_PRODUCTION_URL);

	if (vercelUrl) {
		const origin = vercelUrl.startsWith("http") ? vercelUrl : `https://${vercelUrl}`;

		return `${origin}${normalized}`;
	}

	return `${env.VITE_SERVER_URL}${normalized}`;
}

export const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			retry: 3,
			staleTime: 10 * 1000 * 60,
		},
	},
	queryCache: new QueryCache({
		onError: (error) => {
			console.error(error);
		},
	}),
});

export const trpcClient = createTRPCClient<AppRouter>({
	links: [
		httpBatchStreamLink({
			url: `${getServerUrl(env.VITE_SERVER_URL)}/trpc`,
			headers: async () => {
				const token = await getAccessToken();

				return token ? { Authorization: `Bearer ${token}` } : {};
			},
		}),
	],
});

export const trpc = createTRPCOptionsProxy<AppRouter>({
	client: trpcClient,
	queryClient,
});
