import { type AuthUser } from "@ghurki-cricket/api/types";
import { GithubIcon, LogoutIcon, SearchIcon, UserIcon } from "@ghurki-cricket/icons-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { cn } from "cn";
import { Fragment, useState, useTransition } from "react";

import { sidebarList } from "@/components/app-sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
	Command,
	CommandDialog,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
	CommandSeparator,
} from "@/components/ui/command";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Kbd } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useKeyboardShortcut } from "@/hooks/use-keyboard-shortcut";
import { isDesktopApp, useIsDesktopFullScreen } from "@/lib/desktop";
import { signIn, signOut } from "@/lib/supabase/auth";
import { trpc } from "@/utils/trpc";

const isApplePlatform = () => {
	if (__IS_DESKTOP__ !== false) {
		if (isDesktopApp("mac")) {
			return true;
		}

		if (isDesktopApp("windows")) {
			return false;
		}
	}

	return /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent);
};

export function Header() {
	const isMacDesktop = __IS_DESKTOP__ !== false && isDesktopApp("mac");
	const isDesktopFullScreen = useIsDesktopFullScreen();
	const showMacTrafficLights = isMacDesktop && !isDesktopFullScreen;
	const searchShortcutLabel = isApplePlatform() ? "⌘ + K" : "Ctrl + K";
	const [searchOpen, setSearchOpen] = useState(false);
	const { data: user, isPending } = useQuery(trpc.auth.me.queryOptions());

	useKeyboardShortcut({ key: "k" }, () => setSearchOpen((prev) => !prev));

	return (
		<header
			className={cn(
				"relative z-20 flex h-10 shrink-0 items-center justify-between gap-3 bg-sidebar p-2 sm:pb-0",
				showMacTrafficLights && "pl-19",
			)}
		>
			<div className="flex min-w-0 flex-1 items-center gap-2">
				<SidebarTrigger size="icon" />
				<Separator orientation="vertical" className="my-1.5" />
				<Link to="/" className="truncate pl-1 text-lg font-semibold">
					Ghurki Cricket
				</Link>
			</div>

			<div className="absolute top-2 left-1/2 hidden -translate-x-1/2 items-center justify-center sm:flex">
				<Button variant="outline" aria-label="Search" className="w-64 justify-between md:w-80" onClick={() => setSearchOpen(true)}>
					<span className="flex items-center gap-2 text-muted-foreground">
						<SearchIcon />
						<span>Search...</span>
					</span>
					<Kbd>{searchShortcutLabel}</Kbd>
				</Button>
			</div>

			<div className="flex flex-1 items-center justify-end gap-2">
				<Button variant="ghost" size="icon" aria-label="Search" className="sm:hidden" onClick={() => setSearchOpen(true)}>
					<SearchIcon />
				</Button>
				<AccountDropdown user={user} isPending={isPending} />
			</div>

			<SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
		</header>
	);
}

type SearchDialogProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
};

function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
	const navigate = useNavigate();
	const search = useSearch({ strict: false });

	return (
		<CommandDialog open={open} onOpenChange={onOpenChange} title="Search" description="Navigate to any page in Ghurki Cricket.">
			<Command>
				<CommandInput placeholder="Search pages..." />
				<CommandList>
					<CommandEmpty>No results found.</CommandEmpty>
					{sidebarList.map(({ label, items }, groupIndex) => (
						<Fragment key={label ?? "general"}>
							{groupIndex > 0 && <CommandSeparator />}
							<CommandGroup heading={label ?? "General"}>
								{items.map(({ name, href, icon: Icon, search: itemSchema }) => {
									const parsed = itemSchema?.safeParse(search);

									const itemSearch =
										parsed?.success && parsed.data
											? Object.fromEntries(Object.entries(parsed.data).filter(([, value]) => value !== undefined))
											: {};

									return (
										<CommandItem
											key={href}
											value={label ? `${label} ${name}` : name}
											onSelect={() => {
												onOpenChange(false);
												void navigate({ to: href, search: itemSearch });
											}}
										>
											<Icon />
											<span>{name}</span>
										</CommandItem>
									);
								})}
							</CommandGroup>
						</Fragment>
					))}
				</CommandList>
			</Command>
		</CommandDialog>
	);
}

type AccountDropdownProps = {
	user: AuthUser | null | undefined;
	isPending: boolean;
};

function AccountDropdown({ user, isPending }: AccountDropdownProps) {
	const [isPendingAuth, startAuthTransition] = useTransition();

	const handleSignIn = () => {
		startAuthTransition(async () => {
			await signIn("github");
		});
	};

	const handleSignOut = () => {
		startAuthTransition(async () => {
			await signOut();
		});
	};

	if (isPending) {
		return null;
	}

	if (!user) {
		return (
			<Button disabled={isPendingAuth} onClick={handleSignIn}>
				<GithubIcon />
				<span>{isPendingAuth ? "Signing in..." : "Sign in"}</span>
			</Button>
		);
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger>
				<Avatar>
					{user.avatar && <AvatarImage src={user.avatar} alt={user.name ?? "User"} />}
					<AvatarFallback className="size-1/2" render={<UserIcon />} />
				</Avatar>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-56">
				<div className="flex items-center gap-2.5 px-2 py-1.5">
					<Avatar>
						{user.avatar && <AvatarImage src={user.avatar} alt={user.name ?? "User"} />}
						<AvatarFallback className="size-1/2" render={<UserIcon />} />
					</Avatar>
					<div className="grid min-w-0 flex-1 text-left leading-tight">
						<span className="truncate text-sm font-medium">{user.name ?? "User"}</span>
						{user.email && <span className="truncate text-xs text-muted-foreground">{user.email}</span>}
					</div>
				</div>
				<Separator className="my-1" />
				<DropdownMenuItem variant="destructive" disabled={isPendingAuth} onClick={handleSignOut}>
					<LogoutIcon />
					{isPendingAuth ? "Signing out..." : "Sign out"}
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
