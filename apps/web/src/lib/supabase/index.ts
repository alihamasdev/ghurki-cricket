import { env } from "@ghurki-cricket/env/web";
import { createClient } from "@supabase/supabase-js";

export const { auth, storage } = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_KEY, {
	auth: {
		autoRefreshToken: true,
		persistSession: true,
		detectSessionInUrl: true,
	},
});
