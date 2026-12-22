import type { OAuthProvider } from "@ghurki-cricket/api/types";
import { z } from "zod";

import { DESKTOP_AUTH_CALLBACK_EVENT, DESKTOP_AUTH_REDIRECT_URL, isDesktopApp, openExternalUrl } from "@/lib/desktop";
import { auth } from "@/lib/supabase";

const desktopAuthCallbackSchema = z.object({
	url: z.string(),
});

/**
 * Starts an OAuth sign-in flow with the given provider (defaults to GitHub).
 * In the Electrobun desktop app, opens the OAuth flow in the user's system browser
 * and returns to the app via the `ghurki-cricket://auth/callback` URL scheme.
 */
export async function signIn(provider: OAuthProvider = "github", options?: { redirectTo?: string }) {
	if (__IS_DESKTOP__ !== false && isDesktopApp()) {
		const { data, error } = await auth.signInWithOAuth({
			provider,
			options: {
				redirectTo: options?.redirectTo ?? DESKTOP_AUTH_REDIRECT_URL,
				skipBrowserRedirect: true,
			},
		});

		if (error) {
			throw error;
		}

		if (data.url && openExternalUrl(data.url)) {
			return;
		}
	}

	const redirectTo = options?.redirectTo ?? (typeof window !== "undefined" ? window.location.origin : undefined);

	const { error } = await auth.signInWithOAuth({
		provider,
		options: redirectTo ? { redirectTo } : undefined,
	});

	if (error) {
		throw error;
	}
}

/**
 * Completes a Supabase OAuth callback received via custom desktop URL scheme.
 */
async function handleDesktopAuthCallback(callbackUrl: string): Promise<void> {
	const parsed = new URL(callbackUrl);
	const code = parsed.searchParams.get("code");

	if (code) {
		const { error } = await auth.exchangeCodeForSession(code);

		if (error) {
			throw error;
		}

		return;
	}

	const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ""));
	const accessToken = hashParams.get("access_token");
	const refreshToken = hashParams.get("refresh_token");

	if (accessToken && refreshToken) {
		const { error } = await auth.setSession({
			access_token: accessToken,
			refresh_token: refreshToken,
		});

		if (error) {
			throw error;
		}
	}
}

/**
 * Signs out the current user from the browser session.
 */
export async function signOut() {
	const { error } = await auth.signOut();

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

	const { data } = await auth.getSession();

	return data.session?.access_token ?? null;
}

/**
 * Subscribes to local browser auth state changes (sign-in, sign-out, token refresh, or other tabs).
 * Returns an unsubscribe function.
 */
export function onAuthStateChange(callback: () => void): () => void {
	const { data } = auth.onAuthStateChange(() => {
		callback();
	});

	if (__IS_DESKTOP__ !== false && typeof window !== "undefined") {
		const handleDesktopCallback = (event: Event) => {
			if (!(event instanceof CustomEvent)) {
				return;
			}

			const parsed = desktopAuthCallbackSchema.safeParse(event.detail);

			if (parsed.success) {
				void handleDesktopAuthCallback(parsed.data.url).catch((error) => {
					console.error("Failed to complete desktop sign-in:", error);
				});
			}
		};

		window.addEventListener(DESKTOP_AUTH_CALLBACK_EVENT, handleDesktopCallback);

		return () => {
			data.subscription.unsubscribe();
			window.removeEventListener(DESKTOP_AUTH_CALLBACK_EVENT, handleDesktopCallback);
		};
	}

	return () => {
		data.subscription.unsubscribe();
	};
}
