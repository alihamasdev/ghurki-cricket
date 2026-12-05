import "dotenv/config";
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

function getVercelOrigin() {
	const vercelUrl =
		process.env.VERCEL_ENV === "production"
			? (process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL)
			: (process.env.VERCEL_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL);

	if (!vercelUrl) return undefined;

	return vercelUrl.startsWith("http") ? vercelUrl : `https://${vercelUrl}`;
}

const vercelOrigin = getVercelOrigin();

const runtimeEnv = {
	...process.env,
	CORS_ORIGIN: process.env.CORS_ORIGIN ?? vercelOrigin ?? "*",
};

export const env = createEnv({
	server: {
		DATABASE_URL: z.string().min(1),
		CORS_ORIGIN: z.string().default("*"),
		PORT: z
			.string()
			.optional()
			.default("8000")
			.transform((val) => Number(val)),
		NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
		SUPABASE_STORAGE_URL: z.url().transform((val) => val.replace(/\/+$/, "")),
		SUPABASE_URL: z.url().transform((val) => val.replace(/\/+$/, "")),
		SUPABASE_KEY: z.string().min(1),
		ADMIN_EMAIL: z.email().optional(),
	},
	runtimeEnv: runtimeEnv,
	skipValidation: !!process.env.SKIP_ENV_VALIDATION,
	emptyStringAsUndefined: true,
});
