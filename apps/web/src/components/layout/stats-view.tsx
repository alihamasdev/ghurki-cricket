import { useQuery, type UseQueryOptions } from "@tanstack/react-query";
import type { RowData } from "@tanstack/react-table";
import type React from "react";

import { DataTable, type ColumnDef, DataTableError, DataTableLoader } from "@/components/data-table";
import { PageLayout } from "@/components/layout/page-layout";
import { cn } from "@/lib/utils";

type StatsViewProps<TData extends RowData> = {
	title: string;
	headerRight?: React.ReactNode;
	filters?: React.ReactElement[];
	queryOptions: UseQueryOptions<TData[], any, TData[], any>;
	columns: ColumnDef<TData, any>[];
	defaultSort?: { id: string; desc?: boolean };
	className?: string;
	loaderClassName?: string;
	children?: React.ReactNode;
};

const getFilterGridColsClass = (count: number): string => {
	switch (count) {
		case 1:
			return "grid-cols-1";
		case 2:
		case 4:
			return "grid-cols-2";
		default:
			return "grid-cols-3";
	}
};

export function renderStatsFilters(filters?: React.ReactElement[]) {
	if (!filters || filters.length === 0) return undefined;

	const gridColsClass = getFilterGridColsClass(filters.length);

	return (
		<div className={cn("grid w-full gap-2 md:flex md:w-auto md:flex-wrap md:items-center md:justify-end", gridColsClass)}>
			{filters.map((filter, index) => (
				<div key={filter.key ?? index} className="w-full *:w-full md:w-auto md:*:w-auto">
					{filter}
				</div>
			))}
		</div>
	);
}

export function StatsView<TData extends RowData>({
	title,
	headerRight,
	filters,
	queryOptions,
	columns,
	defaultSort,
	className,
	loaderClassName,
	children,
}: StatsViewProps<TData>) {
	const { data, status, error } = useQuery(queryOptions);

	const header = headerRight ?? renderStatsFilters(filters);

	let content: React.ReactNode = null;

	if (status === "pending") {
		content = <DataTableLoader className={loaderClassName} />;
	} else if (status === "error") {
		content = <DataTableError error={error?.message} className={loaderClassName} />;
	} else if (data) {
		content = (
			<DataTable columns={columns} data={data} defaultSort={defaultSort} className={className}>
				{children}
			</DataTable>
		);
	}

	return (
		<PageLayout title={title} headerRight={header}>
			{content}
		</PageLayout>
	);
}
