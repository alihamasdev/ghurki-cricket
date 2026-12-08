import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { sidebarList } from "@/components/app-sidebar";
import { PageLayout } from "@/components/page-layout";
import { Item, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item";
import { seo } from "@/lib/seo";
import { trpc } from "@/utils/trpc";

export const Route = createFileRoute("/")({
	head: () => seo("Home", "Overview and quick access to Ghurki Cricket stats, matches, players, and teams."),
	component: () => {
		return (
			<PageLayout title="Home">
				<HomeRoute />
			</PageLayout>
		);
	},
});

function HomeRoute() {
	const { data: user } = useQuery(trpc.auth.me.queryOptions());
	const isAdmin = user?.role === "admin";

	return sidebarList.map(({ label, adminOnly, items }, index) => {
		if (adminOnly && !isAdmin) {
			return null;
		}

		return (
			<section key={index} className="space-y-2">
				{label && <h2 className="font-semibold">{label}</h2>}
				<div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
					{items.map(({ name, href, icon: Icon }) => (
						<Item
							key={name}
							render={
								<Link to={href}>
									<ItemMedia variant="icon">
										<Icon className="fill-primary" />
									</ItemMedia>
									<ItemContent>
										<ItemTitle>{name}</ItemTitle>
									</ItemContent>
								</Link>
							}
						/>
					))}
				</div>
			</section>
		);
	});
}
