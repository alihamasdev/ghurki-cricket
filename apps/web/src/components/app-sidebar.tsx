import {
	comparePlayerSchema,
	compareTeamSchema,
	expenseSchema,
	groupSchema,
	matchSchema,
	overSchema,
	statSchema,
} from "@ghurki-cricket/api/schema";
import { Link, type LinkOptions, useLocation, useSearch } from "@tanstack/react-router";
import { type ZodType } from "zod";

import {
	BallIcon,
	BatIcon,
	CalendarIcon,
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
import {
	Sidebar,
	SidebarContent,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar,
} from "@/components/ui/sidebar";

type SidebarItem = Array<{
	name: string;
	href: NonNullable<LinkOptions["to"]>;
	icon: Icon;
	search?: ZodType;
}>;

type SidebarList = Array<{
	label?: string;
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
];

export function AppSidebar() {
	const { state } = useSidebar();
	const { pathname } = useLocation();
	const search = useSearch({ strict: false });

	return (
		<Sidebar variant="floating" collapsible="icon">
			<SidebarHeader>
				<Link to="/" className="flex h-9 items-center justify-center">
					{state === "expanded" ? (
						<h1 className="text-center text-xl font-semibold">Ghurki Cricket</h1>
					) : (
						<StumprIcon className="size-4 fill-primary" />
					)}
				</Link>
			</SidebarHeader>
			<SidebarContent>
				{sidebarList.map(({ label, items }, index) => (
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
				))}
			</SidebarContent>
		</Sidebar>
	);
}
