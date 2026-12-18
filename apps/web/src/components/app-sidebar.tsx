import {
	comparePlayerSchema,
	compareTeamSchema,
	expenseSchema,
	groupSchema,
	matchSchema,
	overSchema,
	statSchema,
} from "@ghurki-cricket/api/schema";
import {
	BallIcon,
	BatIcon,
	CalendarIcon,
	MatchesIcon,
	MedalIcon,
	PlayersIcon,
	PlayerVsPlayerIcon,
	StumpsIcon,
	TeamsIcon,
	TeamStatsIcon,
	TeamVsTeamIcon,
	WalletIcon,
	type Icon,
} from "@ghurki-cricket/icons-react";
import { Link, type LinkOptions, useLocation, useSearch } from "@tanstack/react-router";
import type { ZodType } from "zod";

import { DesktopUpdateButton } from "@/components/desktop-update-button";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar,
} from "@/components/ui/sidebar";
import { isDesktopApp } from "@/lib/desktop";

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
	const { pathname } = useLocation();
	const search = useSearch({ strict: false });
	const { setOpenMobile } = useSidebar();
	const showLegalFooter = __IS_DESKTOP__ !== true && !isDesktopApp();

	return (
		<Sidebar variant="inset" collapsible="icon">
			<SidebarContent>
				{sidebarList.map(({ label, items }, index) => {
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
														<Link to={href} search={itemSearch} onClick={() => setOpenMobile(false)}>
															<Icon />
															<span>{name}</span>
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
			<SidebarFooter className="overflow-hidden empty:hidden">
				{showLegalFooter && (
					<div className="flex items-center gap-4 px-2 text-xs whitespace-nowrap text-muted-foreground transition-opacity duration-200 ease-linear group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:opacity-0">
						<Link to="/privacy-policy" className="truncate transition-colors hover:text-foreground" onClick={() => setOpenMobile(false)}>
							Privacy Policy
						</Link>
						<Link to="/terms-of-service" className="truncate transition-colors hover:text-foreground" onClick={() => setOpenMobile(false)}>
							Terms of Service
						</Link>
					</div>
				)}
				{__IS_DESKTOP__ === true && <DesktopUpdateButton />}
			</SidebarFooter>
		</Sidebar>
	);
}
