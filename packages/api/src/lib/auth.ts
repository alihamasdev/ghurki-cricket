import { env } from "@ghurki-cricket/env/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import { type AuthUser, type UserRole } from "./types";

const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_KEY, {
	auth: {
		autoRefreshToken: false,
		persistSession: false,
		detectSessionInUrl: false,
	},
});

const userMetadataSchema = z.object({
	full_name: z.string().optional(),
	name: z.string().optional(),
	user_name: z.string().optional(),
	avatar_url: z.string().optional(),
	picture: z.string().optional(),
});

const nonEmpty = (value: string | undefined) => {
	if (!value) {
		return null;
	}

	const trimmed = value.trim();

	return trimmed.length > 0 ? trimmed : null;
};

/**
 * Resolves a user's role by comparing their email against the configured admin email.
 */
export function resolveUserRole(email: string | null | undefined, adminEmail: string | undefined): UserRole {
	if (!email || !adminEmail) {
		return "user";
	}

	return email.trim().toLowerCase() === adminEmail.trim().toLowerCase() ? "admin" : "user";
}

/**
 * Extracts a Bearer token from an Authorization header value.
 */
export function extractBearerToken(authorizationHeader: string | string[] | undefined): string | null {
	const headerValue = Array.isArray(authorizationHeader) ? authorizationHeader[0] : authorizationHeader;

	if (!headerValue) {
		return null;
	}

	const [scheme, token] = headerValue.trim().split(/\s+/, 2);

	if (!scheme || !token || scheme.toLowerCase() !== "bearer") {
		return null;
	}

	return token;
}

/**
 * Verifies a Supabase access token and returns the authenticated user with their resolved role.
 */
export async function verifyAccessToken(token: string): Promise<AuthUser | null> {
	const { data, error } = await supabase.auth.getUser(token);

	if (error || !data.user) {
		return null;
	}

	const parsedMeta = userMetadataSchema.safeParse(data.user.user_metadata);
	const meta = parsedMeta.success ? parsedMeta.data : {};

	return {
		id: data.user.id,
		email: data.user.email ?? null,
		name: nonEmpty(meta.full_name) ?? nonEmpty(meta.name) ?? nonEmpty(meta.user_name),
		avatar: nonEmpty(meta.avatar_url) ?? nonEmpty(meta.picture),
		role: resolveUserRole(data.user.email, env.ADMIN_EMAIL),
	};
}
