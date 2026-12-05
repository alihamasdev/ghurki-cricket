import { type CreateExpressContextOptions } from "@trpc/server/adapters/express";

import { extractBearerToken, verifyAccessToken } from "./lib/auth";

export async function createContext(opts: CreateExpressContextOptions) {
	const token = extractBearerToken(opts.req.headers.authorization);
	const user = token ? await verifyAccessToken(token) : null;

	return { user };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
