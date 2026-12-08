import {
	comparePlayerSchema,
	compareTeamSchema,
	expenseSchema,
	groupSchema,
	matchSchema,
	overSchema,
	statSchema,
} from "@ghurki-cricket/api/schema";
import { type AuthUser } from "@ghurki-cricket/api/types";
import { useQuery } from "@tanstack/react-query";
import { Link, type LinkOptions, useLocation, useSearch } from "@tanstack/react-router";
import { cn } from "cn";
import { UserIcon } from "lucide-react";
import { useTransition } from "react";
import { type ZodType } from "zod";

import {
	BallIcon,
	BatIcon,
	CalendarIcon,
	DatabaseIcon,
	GithubIcon,
	MatchesIcon,
	MedalIcon,
	PlayersIcon,
	StumprIcon,
	StumpsIcon,
	TeamsIcon,
	TeamStatsIcon,
	WalletIcon,
	TeamVsTeamIcon,
	PlayerVsPlayerIcon,
	type Icon,
} from "@/components/icons";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar,
} from "@/components/ui/sidebar";
import { signIn } from "@/lib/auth";
import { trpc } from "@/utils/trpc";

type SidebarItem = Array<{
	name: string;
	href: NonNullable<LinkOptions["to"]>;
	icon: Icon;
	search?: ZodType;
}>;

type SidebarList = Array<{
	label?: string;
	adminOnly?: boolean;
	items: SidebarItem;
}>;

export const sidebarList: SidebarList = [
	{
		items: [
			{ name: "Matches", href: "/matches", icon: MatchesIcon, search: matchSchema },
			{ name: "Teams", href: "/teams", icon: TeamsIcon },
			{ name: "Players", href: "/players", icon: PlayersIcon, search: groupSchema },
			{ name: "Expense", href: "/expense", icon: WalletIcon, search: expenseSchema },
		],
	},
	{
		label: "Stats",
		items: [
			{ name: "Teams", href: "/stats/teams", icon: TeamStatsIcon, search: overSchema },
			{ name: "Batting", href: "/stats/batting", icon: BatIcon, search: statSchema },
			{ name: "Bowling", href: "/stats/bowling", icon: BallIcon, search: statSchema },
			{ name: "Fielding", href: "/stats/fielding", icon: StumpsIcon, search: statSchema },
			{ name: "POTM", href: "/stats/potm", icon: MedalIcon, search: statSchema },
			{ name: "Attendance", href: "/stats/attendance", icon: CalendarIcon, search: statSchema },
		],
	},
	{
		label: "Compare",
		items: [
			{ name: "Team vs Team", href: "/compare/teams", icon: TeamVsTeamIcon, search: compareTeamSchema },
			{ name: "Player vs Player", href: "/compare/players", icon: PlayerVsPlayerIcon, search: comparePlayerSchema },
		],
	},
	{
		label: "Admin",
		adminOnly: true,
		items: [{ name: "SQL Editor", href: "/sql-editor", icon: DatabaseIcon }],
	},
];

export function AppSidebar() {
	const { state } = useSidebar();
	const { pathname } = useLocation();
	const search = useSearch({ strict: false });

	const { data: user, isPending } = useQuery(trpc.auth.me.queryOptions());
	const isAdmin = user?.role === "admin";

	return (
		<Sidebar variant="floating" collapsible="icon">
			<SidebarHeader>
				<Link to="/" className={cn("flex items-center justify-center", state === "collapsed" && "size-8")}>
					{state === "expanded" ? (
						<h1 className="text-center text-xl font-semibold">Ghurki Cricket</h1>
					) : (
						<StumprIcon className="size-4 fill-primary" />
					)}
				</Link>
			</SidebarHeader>
			<SidebarContent>
				{sidebarList.map(({ label, adminOnly, items }, index) => {
					if (adminOnly && !isAdmin) {
						return null;
					}

					return (
						<SidebarGroup key={index}>
							{label && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
							<SidebarGroupContent>
								<SidebarMenu>
									{items.map(({ name, href, icon: Icon, search: itemSchema }) => {
										const parsed = itemSchema?.safeParse(search);

										const itemSearch =
											parsed?.success && parsed.data
												? Object.fromEntries(Object.entries(parsed.data).filter(([, value]) => value !== undefined))
												: {};

										return (
											<SidebarMenuItem key={name}>
												<SidebarMenuButton
													tooltip={name}
													isActive={pathname.startsWith(href)}
													render={
														<Link to={href} search={itemSearch}>
															<Icon />
															{name}
														</Link>
													}
												/>
											</SidebarMenuItem>
										);
									})}
								</SidebarMenu>
							</SidebarGroupContent>
						</SidebarGroup>
					);
				})}
			</SidebarContent>
			<SidebarFooter>
				<SidebarMenu>
					<SidebarMenuItem>
						<AccountButton user={user} isPending={isPending} />
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarFooter>
		</Sidebar>
	);
}

type AccountButtonProps = {
	user: AuthUser | null | undefined;
	isPending: boolean;
};

function AccountButton({ user, isPending }: AccountButtonProps) {
	const { pathname } = useLocation();
	const [isPendingAuth, startTransition] = useTransition();

	const handleSignIn = () => {
		startTransition(async () => {
			await signIn("github");
		});
	};

	if (isPending) {
		return;
	}

	if (!user) {
		return (
			<SidebarMenuButton tooltip="Sign in with GitHub" disabled={isPendingAuth} onClick={handleSignIn}>
				<GithubIcon />
				<span>{isPendingAuth ? "Signing in..." : "Sign in with GitHub"}</span>
			</SidebarMenuButton>
		);
	}

	return (
		<SidebarMenuButton
			size="lg"
			tooltip="Account"
			isActive={pathname.startsWith("/account")}
			render={
				<Link to="/account">
					<Avatar>
						{user.avatar && <AvatarImage src={user.avatar} alt={user.name ?? "User"} />}
						<AvatarFallback className="size-1/2" render={<UserIcon />} />
					</Avatar>
					<div className="grid flex-1 text-left text-sm leading-tight">
						<span className="truncate font-medium">{user.name}</span>
						<span className="truncate text-xs">{user.email}</span>
					</div>
				</Link>
			}
		/>
	);
}
