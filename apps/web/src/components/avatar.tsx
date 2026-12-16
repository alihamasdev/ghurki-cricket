import { env } from "@ghurki-cricket/env/web";
import { ShieldIcon, UserIcon } from "@ghurki-cricket/icons-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

type AvatarVariant = "avatar" | "profile";

const getDefaultPlayerBaseUrl = (): string => {
	if (env.VITE_SERVER_URL.startsWith("http://") || env.VITE_SERVER_URL.startsWith("https://")) {
		return new URL(env.VITE_SERVER_URL).origin;
	}

	return "";
};

export const getPlayerImageUrl = (
	name: string,
	variant: AvatarVariant = "avatar",
	baseUrl = getDefaultPlayerBaseUrl(),
	version?: string | null,
): string => {
	if (!name) return "";

	const normalizedName = encodeURIComponent(name.trim().toLowerCase());
	const query = version ? `?v=${encodeURIComponent(version)}` : "";

	return `${baseUrl}/players/${normalizedName}/${variant}.webp${query}`;
};

type PlayerAvatarProps = React.ComponentProps<typeof Avatar> & {
	name: string;
	variant?: AvatarVariant;
	version?: string | null;
	style?: React.CSSProperties;
};

export function PlayerAvatar({ name, variant = "avatar", version, ...props }: PlayerAvatarProps) {
	const src = getPlayerImageUrl(name, variant, undefined, version);

	return (
		<Avatar size="sm" {...props} data-name={src}>
			{src && <AvatarImage src={src} alt={name} />}
			<AvatarFallback className="size-1/2" render={<UserIcon />} />
		</Avatar>
	);
}

export function PlayerCell({ name, variant = "avatar", style, ...props }: PlayerAvatarProps) {
	return (
		<div className="flex items-center gap-2" style={style}>
			<PlayerAvatar name={name} variant={variant} {...props} />
			<span className="font-medium">{name}</span>
		</div>
	);
}

type TeamAvatarProps = React.ComponentProps<typeof Avatar> & {
	name?: string;
};

export function TeamAvatar({ name: _name, ...props }: TeamAvatarProps) {
	return (
		<Avatar {...props}>
			<AvatarFallback className="size-1/2" render={<ShieldIcon />} />
		</Avatar>
	);
}
