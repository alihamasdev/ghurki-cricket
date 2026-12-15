import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

const serverUrlSchema = z
	.union([z.url(), z.string().regex(/^\/(?!\/)/, "Use a full URL or a same-origin path like /api")])
	.transform((val) => val.replace(/\/+$/, ""))
	.default("/api");

export const env = createEnv({
	clientPrefix: "VITE_",
	client: {
		VITE_SERVER_URL: serverUrlSchema,
		VITE_SUPABASE_URL: z.url().transform((val) => val.replace(/\/+$/, "")),
		VITE_SUPABASE_KEY: z.string().min(1),
	},
	runtimeEnv: import.meta.env,
	emptyStringAsUndefined: true,
});
