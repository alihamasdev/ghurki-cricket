import { useNavigate, useSearch } from "@tanstack/react-router";

import { EachTeamIcon } from "@/components/icons";
import { Toggle } from "@/components/ui/toggle";

export function EachTeamFilter() {
	const navigate = useNavigate();
	const { each } = useSearch({ strict: false });

	const isEach = each === true;

	return (
		<Toggle
			variant="outline"
			pressed={isEach}
			onPressedChange={(pressed) => {
				navigate({ to: ".", search: (prev) => ({ ...prev, each: pressed ? true : undefined }) });
			}}
		>
			<EachTeamIcon data-icon="inline-start" />
			Each Team
		</Toggle>
	);
}
