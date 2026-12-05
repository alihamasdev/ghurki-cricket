import { type OAuthProvider } from "@ghurki-cricket/api/types";
import { env } from "@ghurki-cricket/env/web";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_KEY, {
	auth: {
		autoRefreshToken: true,
		persistSession: true,
		detectSessionInUrl: true,
	},
});

/**
 * Starts an OAuth sign-in flow with the given provider (defaults to GitHub).
 */
export async function signIn(provider: OAuthProvider = "github", options?: { redirectTo?: string }) {
	const redirectTo = options?.redirectTo ?? (typeof window !== "undefined" ? window.location.origin : undefined);

	const { error } = await supabase.auth.signInWithOAuth({
		provider,
		options: redirectTo ? { redirectTo } : undefined,
	});

	if (error) {
		throw error;
	}
}

/**
 * Signs out the current user from the browser session.
 */
export async function signOut() {
	const { error } = await supabase.auth.signOut();

	if (error) {
		throw error;
	}
}

/**
 * Returns the current session access token in browser environments.
 */
export async function getAccessToken(): Promise<string | null> {
	if (typeof window === "undefined") {
		return null;
	}

	const { data } = await supabase.auth.getSession();

	return data.session?.access_token ?? null;
}

/**
 * Subscribes to local browser auth state changes (sign-in, sign-out, token refresh, or other tabs).
 * Returns an unsubscribe function.
 */
export function onAuthStateChange(callback: () => void): () => void {
	const { data } = supabase.auth.onAuthStateChange(() => {
		callback();
	});

	return () => data.subscription.unsubscribe();
}
