import type { AppRouter } from "@ghurki-cricket/api/router";
import { env } from "@ghurki-cricket/env/native";
import { QueryClient } from "@tanstack/react-query";
import { createTRPCClient, httpBatchLink, routerType } from "@trpc/client";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";

export const queryClient = new QueryClient();

const trpcClient = createTRPCClient({
	router: routerType<AppRouter>(),
	links: [
		httpBatchLink({
			url: `${env.EXPO_PUBLIC_SERVER_URL}/trpc`,
		}),
	],
});

export const trpc = createTRPCOptionsProxy<AppRouter>({
	client: trpcClient,
	queryClient,
});
