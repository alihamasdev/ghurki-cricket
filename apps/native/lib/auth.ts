import { type OAuthProvider } from "@ghurki-cricket/api/types";
import { env } from "@ghurki-cricket/env/native";
import { createClient, type SupportedStorage } from "@supabase/supabase-js";

function createNativeClient(storage?: SupportedStorage) {
	return createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.EXPO_PUBLIC_SUPABASE_KEY, {
		auth: {
			storage,
			autoRefreshToken: true,
			persistSession: true,
			detectSessionInUrl: false,
		},
	});
}

let supabase = createNativeClient();

/**
 * Configures the native auth client with a persistent storage adapter (e.g. AsyncStorage or SecureStore).
 * Call once at app startup before signing in.
 */
export function configureNativeAuth(storage: SupportedStorage) {
	supabase = createNativeClient(storage);
}

/**
 * Starts an OAuth sign-in flow and returns the authorization URL to open in an in-app browser session.
 */
export async function signIn(provider: OAuthProvider = "github", options?: { redirectTo?: string }): Promise<string> {
	const { data, error } = await supabase.auth.signInWithOAuth({
		provider,
		options: {
			redirectTo: options?.redirectTo,
			skipBrowserRedirect: true,
		},
	});

	if (error) {
		throw error;
	}

	if (!data.url) {
		throw new Error("OAuth sign-in did not return a redirect URL.");
	}

	return data.url;
}

/**
 * Completes an OAuth sign-in by exchanging the callback URL's authorization code for a session.
 */
export async function completeOAuthSignIn(callbackUrl: string) {
	const { error } = await supabase.auth.exchangeCodeForSession(callbackUrl);

	if (error) {
		throw error;
	}
}

/**
 * Signs out the current user from the native session.
 */
export async function signOut() {
	const { error } = await supabase.auth.signOut();

	if (error) {
		throw error;
	}
}

/**
 * Returns the current session access token.
 */
export async function getAccessToken(): Promise<string | null> {
	const { data } = await supabase.auth.getSession();

	return data.session?.access_token ?? null;
}

/**
 * Subscribes to local auth state changes and returns an unsubscribe function.
 */
export function onAuthStateChange(callback: () => void): () => void {
	const {
		data: { subscription },
	} = supabase.auth.onAuthStateChange(() => {
		callback();
	});

	return () => subscription.unsubscribe();
}
