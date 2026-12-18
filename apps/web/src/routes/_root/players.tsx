import { groupSchema } from "@ghurki-cricket/api/schema";
import { EllipsisIcon, PencilIcon, TrashIcon } from "@ghurki-cricket/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState, useTransition } from "react";

import { PlayerAvatar } from "@/components/avatar";
import { EditPlayerSheet, type EditablePlayer } from "@/components/edit-player-sheet";
import { GroupFilter } from "@/components/filters/group-filter";
import { PageError, PageLayout } from "@/components/layout/page-layout";
import { renderStatsFilters } from "@/components/layout/stats-view";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { seo } from "@/lib/seo";
import { deletePlayerImages } from "@/lib/supabase/storage";
import { trpc } from "@/utils/trpc";

export const Route = createFileRoute("/_root/players")({
	validateSearch: groupSchema,
	head: () => seo("Players", "View all player profiles and squad rosters for Ghurki Cricket."),
	component: () => {
		const { data: user } = useQuery(trpc.auth.me.queryOptions());

		return (
			<PageLayout title="Players" headerRight={renderStatsFilters([<GroupFilter key="group" />])}>
				<PlayersRoute isAdmin={user?.role === "admin"} />
			</PageLayout>
		);
	},
});

function PlayersRoute({ isAdmin }: { isAdmin: boolean }) {
	const { group } = Route.useSearch();
	const queryClient = useQueryClient();

	const { data, status, error } = useQuery(trpc.players.list.queryOptions({ group }));
	const deleteMutation = useMutation(trpc.admin.players.delete.mutationOptions());

	const [isDeleting, startDeleteTransition] = useTransition();
	const [editingPlayer, setEditingPlayer] = useState<EditablePlayer | null>(null);

	const handleDeletePlayer = (name: string) => {
		if (isDeleting || !window.confirm(`Delete "${name}"?`)) {
			return;
		}

		startDeleteTransition(async () => {
			try {
				await deleteMutation.mutateAsync({ name });
				await deletePlayerImages(name);
				await queryClient.invalidateQueries({ queryKey: trpc.players.list.queryKey() });
			} catch (err) {
				const message = err instanceof Error ? err.message : `Cannot delete "${name}".`;
				window.alert(message);
			}
		});
	};

	if (status === "pending") {
		return (
			<div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
				{Array.from({ length: 10 }).map((_, i) => (
					<Skeleton key={i} className="h-16" />
				))}
			</div>
		);
	}

	if (status === "error") {
		return <PageError error={error.message} />;
	}

	return (
		<>
			<div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
				{data.map((player) => (
					<Item key={player.name}>
						<ItemMedia>
							<PlayerAvatar name={player.name} size="default" variant="profile" version={player.avatar} />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>{player.name}</ItemTitle>
							<ItemDescription>{player.role}</ItemDescription>
						</ItemContent>
						{isAdmin && (
							<ItemActions>
								<DropdownMenu>
									<DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
										<EllipsisIcon />
									</DropdownMenuTrigger>
									<DropdownMenuContent>
										<DropdownMenuItem onClick={() => setEditingPlayer(player)}>
											<PencilIcon />
											Edit
										</DropdownMenuItem>
										<DropdownMenuItem variant="destructive" onClick={() => handleDeletePlayer(player.name)}>
											<TrashIcon />
											Delete
										</DropdownMenuItem>
									</DropdownMenuContent>
								</DropdownMenu>
							</ItemActions>
						)}
					</Item>
				))}
			</div>

			{isAdmin && <EditPlayerSheet key={editingPlayer?.name ?? "closed"} player={editingPlayer} onClose={() => setEditingPlayer(null)} />}
		</>
	);
}
