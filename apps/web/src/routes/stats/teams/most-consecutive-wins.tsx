import { type TeamConsecutiveWinsStat } from "@ghurki-cricket/api/types";
import { createFileRoute } from "@tanstack/react-router";

import { type ColumnDef } from "@/components/data-table";
import { StatsView } from "@/components/layout/stats-view";
import { seo } from "@/lib/seo";
import { trpc } from "@/utils/trpc";

const columns: ColumnDef<TeamConsecutiveWinsStat>[] = [
	{ accessorKey: "team", header: "Team" },
	{ accessorKey: "wins", header: "Wins" },
];

export const Route = createFileRoute("/stats/teams/most-consecutive-wins")({
	head: () => seo("Most Consecutive Wins", "Longest consecutive match winning streaks by teams for Ghurki Cricket."),
	component: () => {
		return (
			<StatsView
				title="Most consecutive wins"
				queryOptions={trpc.teams.consecutiveWins.queryOptions()}
				columns={columns}
				defaultSort={{ id: "wins", desc: true }}
				loaderClassName="h-93"
			/>
		);
	},
});
