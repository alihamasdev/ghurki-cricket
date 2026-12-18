import { storage } from "@/lib/supabase";

const PLAYERS_BUCKET = "players";

export function normalizePlayerStorageKey(name: string): string {
	return name.trim().toLowerCase();
}

function getPlayerStoragePaths(name: string) {
	const key = normalizePlayerStorageKey(name);

	return {
		profile: `profiles/${key}.webp`,
		avatar: `avatars/${key}.webp`,
	};
}

function isNotFoundError(message: string): boolean {
	const normalized = message.toLowerCase();

	return normalized.includes("not found") || normalized.includes("does not exist") || normalized.includes("404");
}

export async function uploadPlayerImages(name: string, profileBlob: Blob, avatarBlob: Blob): Promise<void> {
	const paths = getPlayerStoragePaths(name);

	const [profileResult, avatarResult] = await Promise.all([
		storage.from(PLAYERS_BUCKET).upload(paths.profile, profileBlob, {
			contentType: "image/webp",
			upsert: true,
		}),
		storage.from(PLAYERS_BUCKET).upload(paths.avatar, avatarBlob, {
			contentType: "image/webp",
			upsert: true,
		}),
	]);

	if (profileResult.error || avatarResult.error) {
		throw new Error(profileResult.error?.message ?? avatarResult.error?.message ?? "Failed to upload player images.");
	}
}

export async function renamePlayerImages(oldName: string, newName: string): Promise<void> {
	if (normalizePlayerStorageKey(oldName) === normalizePlayerStorageKey(newName)) {
		return;
	}

	const oldPaths = getPlayerStoragePaths(oldName);
	const newPaths = getPlayerStoragePaths(newName);

	const [profileResult, avatarResult] = await Promise.all([
		storage.from(PLAYERS_BUCKET).move(oldPaths.profile, newPaths.profile),
		storage.from(PLAYERS_BUCKET).move(oldPaths.avatar, newPaths.avatar),
	]);

	const profileError = profileResult.error && !isNotFoundError(profileResult.error.message) ? profileResult.error : null;
	const avatarError = avatarResult.error && !isNotFoundError(avatarResult.error.message) ? avatarResult.error : null;

	if (profileError || avatarError) {
		throw new Error(profileError?.message ?? avatarError?.message ?? "Failed to move player images.");
	}
}

export async function deletePlayerImages(name: string): Promise<void> {
	const paths = getPlayerStoragePaths(name);

	const { error } = await storage.from(PLAYERS_BUCKET).remove([paths.profile, paths.avatar]);

	if (error && !isNotFoundError(error.message)) {
		throw new Error(error.message);
	}
}
