import type { AppRouter } from "@ghurki-cricket/api/router";
import { env } from "@ghurki-cricket/env/web";
import { QueryCache, QueryClient } from "@tanstack/react-query";
import { createTRPCClient, httpBatchStreamLink, routerType } from "@trpc/client";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";

import { getAccessToken } from "@/lib/supabase/auth";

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

export const trpcClient = createTRPCClient({
	router: routerType<AppRouter>(),
	links: [
		httpBatchStreamLink({
			url: `${env.VITE_SERVER_URL}/trpc`,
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
