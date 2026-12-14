import { db } from "@ghurki-cricket/db";
import { TRPCError } from "@trpc/server";

import { adminProcedure, router } from "../index";
import type { GroupFilter } from "../lib/filters";
import { playerSchema } from "../lib/schemas";

type UpdatedPlayer = {
	name: string;
	role: string;
	group: GroupFilter;
	avatar: string | null;
};

const normalizeStorageKey = (name: string): string => name.trim().toLowerCase();

const formatPlayerStatSummary = (counts: {
	batting: number;
	bowling: number;
	fielding: number;
	potm: number;
	battingRecords: number;
	bowlingRecords: number;
}): string => {
	const parts: string[] = [];

	if (counts.batting > 0) parts.push(`${counts.batting} batting`);

	if (counts.bowling > 0) parts.push(`${counts.bowling} bowling`);

	if (counts.fielding > 0) parts.push(`${counts.fielding} fielding`);

	if (counts.potm > 0) parts.push(`${counts.potm} POTM`);

	const h2h = counts.battingRecords + counts.bowlingRecords;

	if (h2h > 0) parts.push(`${h2h} head-to-head`);

	return parts.join(", ");
};

export const adminRouter = router({
	players: router({
		update: adminProcedure.input(playerSchema).mutation(async ({ input }): Promise<UpdatedPlayer> => {
			const existing = await db.players.findUnique({
				where: { name: input.currentName },
				select: { name: true, avatar: true },
			});

			if (!existing) {
				throw new TRPCError({ code: "NOT_FOUND", message: `Player "${input.currentName}" not found.` });
			}

			const isRenaming = input.name !== input.currentName;

			if (isRenaming) {
				const sameExact = await db.players.findUnique({
					where: { name: input.name },
					select: { name: true },
				});

				if (sameExact) {
					throw new TRPCError({ code: "CONFLICT", message: `A player named "${input.name}" already exists.` });
				}

				const oldKey = normalizeStorageKey(input.currentName);
				const newKey = normalizeStorageKey(input.name);

				if (oldKey !== newKey) {
					const allNames = await db.players.findMany({ select: { name: true } });

					const keyConflict = allNames.find((player) => player.name !== input.currentName && normalizeStorageKey(player.name) === newKey);

					if (keyConflict) {
						throw new TRPCError({
							code: "CONFLICT",
							message: `Player name conflicts with "${keyConflict.name}" in image storage.`,
						});
					}
				}
			}

			return await db.players.update({
				where: { name: input.currentName },
				data: {
					name: input.name,
					group: input.group,
					role: input.role,
					avatar: input.avatar === undefined ? existing.avatar : input.avatar,
				},
				select: {
					name: true,
					role: true,
					group: true,
					avatar: true,
				},
			});
		}),

		delete: adminProcedure.input(playerSchema.pick({ name: true })).mutation(async ({ input }): Promise<{ name: string }> => {
			const existing = await db.players.findUnique({
				where: { name: input.name },
				select: {
					name: true,
					_count: {
						select: {
							potm: true,
							batting: true,
							bowling: true,
							fielding: true,
							battingRecords: true,
							bowlingRecords: true,
						},
					},
				},
			});

			if (!existing) {
				throw new TRPCError({ code: "NOT_FOUND", message: `Player "${input.name}" not found.` });
			}

			const totalStats =
				existing._count.batting +
				existing._count.bowling +
				existing._count.fielding +
				existing._count.potm +
				existing._count.battingRecords +
				existing._count.bowlingRecords;

			if (totalStats > 0) {
				const summary = formatPlayerStatSummary(existing._count);
				throw new TRPCError({
					code: "PRECONDITION_FAILED",
					message: `Cannot delete "${input.name}" because they have recorded stats (${summary}).`,
				});
			}

			await db.players.delete({ where: { name: input.name } });

			return { name: input.name };
		}),
	}),
});
