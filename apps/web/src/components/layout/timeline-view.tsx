import type { TimelineData } from "@ghurki-cricket/api/types";
import { useQuery, type UseQueryOptions } from "@tanstack/react-query";
import type React from "react";

import { DataTableError, DataTableLoader } from "@/components/data-table";
import { PageLayout } from "@/components/layout/page-layout";
import { renderStatsFilters } from "@/components/layout/stats-view";
import { Timeline } from "@/components/timeline";

type TimelineViewProps = {
	title: string;
	headerRight?: React.ReactNode;
	filters?: React.ReactElement[];
	queryOptions: UseQueryOptions<TimelineData, any, TimelineData, any>;
	chartTitle?: string;
	unit?: string;
};

export function TimelineView({ title, headerRight, filters, queryOptions, chartTitle = title, unit }: TimelineViewProps) {
	const { data, status, error } = useQuery(queryOptions);

	const header = headerRight ?? renderStatsFilters(filters);

	let content: React.ReactNode = null;

	if (status === "pending") {
		content = <DataTableLoader className="aspect-video h-auto" />;
	} else if (status === "error") {
		content = <DataTableError error={error?.message} className="aspect-video h-auto" />;
	} else if (data) {
		content = <Timeline title={chartTitle} unit={unit} timeline={data} />;
	}

	return (
		<PageLayout title={title} headerRight={header}>
			{content}
		</PageLayout>
	);
}
