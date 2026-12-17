import { BallIcon } from "@ghurki-cricket/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";

import { PageError } from "@/components/layout/page-layout";
import { FilterSheet } from "@/components/ui/filter-sheet";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { trpc } from "@/utils/trpc";

export function OversFilter() {
	const { overs } = useSearch({ strict: false });

	const getValue = () => {
		if (overs) return `${overs} Overs`;

		return "All Overs";
	};

	return (
		<FilterSheet title="Select Overs" value={getValue()} icon={BallIcon}>
			<OversOptions />
		</FilterSheet>
	);
}

function OversOptions() {
	const navigate = useNavigate();
	const { overs, rivalry, date } = useSearch({ strict: false });

	const { data, isPending, isError, error } = useQuery(
		trpc.filters.listOvers.queryOptions({
			rivalry: rivalry,
			date: date,
		}),
	);

	if (isError) {
		return <PageError error={error.message} />;
	}

	return (
		<>
			<RadioGroup
				length={1}
				isLoading={isPending}
				value={overs ? "" : "all-overs"}
				onValueChange={() => {
					navigate({ to: ".", search: (prev) => ({ ...prev, overs: undefined }) });
				}}
			>
				<RadioGroupItem value="all-overs" label="All Overs" description={`${data?.totalMatches} matches`} />
			</RadioGroup>

			<RadioGroup
				isLoading={isPending}
				value={overs ? overs.toString() : undefined}
				onValueChange={(val: string) => {
					navigate({ to: ".", search: (prev) => ({ ...prev, overs: Number(val) }) });
				}}
			>
				{data?.overs.map((item) => (
					<RadioGroupItem
						key={item.overs}
						value={item.overs.toString()}
						label={`${item.overs} Overs`}
						description={`${item.count} matches`}
					/>
				))}
			</RadioGroup>
		</>
	);
}
