import { db, type Prisma } from "@ghurki-cricket/db";
import { TRPCError } from "@trpc/server";
import vm from "node:vm";
import { z } from "zod";

import { adminProcedure, router } from "../index";

const MAX_ROWS = 500;
const EXECUTION_TIMEOUT_MS = 5000;

const jsonStringSchema = z.any().transform((value) => {
	const formatted = JSON.stringify(
		value,
		(_key, current) => {
			if (z.bigint().safeParse(current).success) {
				return String(current);
			}

			return current;
		},
		2,
	);

	return formatted ?? "undefined";
});

const cellSchema = z
	.union([
		z.string(),
		z.number(),
		z.boolean(),
		z.null(),
		z.bigint().transform((val) => val.toString()),
		z.date().transform((val) => val.toISOString()),
	])
	.catch((ctx) => jsonStringSchema.parse(ctx.value));

const tableResultSchema = z.array(z.record(z.string(), cellSchema));

const runQueryInputSchema = z.object({
	query: z.string().trim().min(1, "Query cannot be empty").max(10_000, "Query is too long"),
});

const createReadOnlyDb = (tx: Prisma.TransactionClient) => {
	return {
		teams: {
			findMany: tx.teams.findMany.bind(tx.teams),
			findFirst: tx.teams.findFirst.bind(tx.teams),
			findFirstOrThrow: tx.teams.findFirstOrThrow.bind(tx.teams),
			findUnique: tx.teams.findUnique.bind(tx.teams),
			findUniqueOrThrow: tx.teams.findUniqueOrThrow.bind(tx.teams),
			count: tx.teams.count.bind(tx.teams),
			aggregate: tx.teams.aggregate.bind(tx.teams),
			groupBy: tx.teams.groupBy.bind(tx.teams),
		},
		players: {
			findMany: tx.players.findMany.bind(tx.players),
			findFirst: tx.players.findFirst.bind(tx.players),
			findFirstOrThrow: tx.players.findFirstOrThrow.bind(tx.players),
			findUnique: tx.players.findUnique.bind(tx.players),
			findUniqueOrThrow: tx.players.findUniqueOrThrow.bind(tx.players),
			count: tx.players.count.bind(tx.players),
			aggregate: tx.players.aggregate.bind(tx.players),
			groupBy: tx.players.groupBy.bind(tx.players),
		},
		rivalries: {
			findMany: tx.rivalries.findMany.bind(tx.rivalries),
			findFirst: tx.rivalries.findFirst.bind(tx.rivalries),
			findFirstOrThrow: tx.rivalries.findFirstOrThrow.bind(tx.rivalries),
			findUnique: tx.rivalries.findUnique.bind(tx.rivalries),
			findUniqueOrThrow: tx.rivalries.findUniqueOrThrow.bind(tx.rivalries),
			count: tx.rivalries.count.bind(tx.rivalries),
			aggregate: tx.rivalries.aggregate.bind(tx.rivalries),
			groupBy: tx.rivalries.groupBy.bind(tx.rivalries),
		},
		dates: {
			findMany: tx.dates.findMany.bind(tx.dates),
			findFirst: tx.dates.findFirst.bind(tx.dates),
			findFirstOrThrow: tx.dates.findFirstOrThrow.bind(tx.dates),
			findUnique: tx.dates.findUnique.bind(tx.dates),
			findUniqueOrThrow: tx.dates.findUniqueOrThrow.bind(tx.dates),
			count: tx.dates.count.bind(tx.dates),
			aggregate: tx.dates.aggregate.bind(tx.dates),
			groupBy: tx.dates.groupBy.bind(tx.dates),
		},
		attendance: {
			findMany: tx.attendance.findMany.bind(tx.attendance),
			findFirst: tx.attendance.findFirst.bind(tx.attendance),
			findFirstOrThrow: tx.attendance.findFirstOrThrow.bind(tx.attendance),
			findUnique: tx.attendance.findUnique.bind(tx.attendance),
			findUniqueOrThrow: tx.attendance.findUniqueOrThrow.bind(tx.attendance),
			count: tx.attendance.count.bind(tx.attendance),
			aggregate: tx.attendance.aggregate.bind(tx.attendance),
			groupBy: tx.attendance.groupBy.bind(tx.attendance),
		},
		matches: {
			findMany: tx.matches.findMany.bind(tx.matches),
			findFirst: tx.matches.findFirst.bind(tx.matches),
			findFirstOrThrow: tx.matches.findFirstOrThrow.bind(tx.matches),
			findUnique: tx.matches.findUnique.bind(tx.matches),
			findUniqueOrThrow: tx.matches.findUniqueOrThrow.bind(tx.matches),
			count: tx.matches.count.bind(tx.matches),
			aggregate: tx.matches.aggregate.bind(tx.matches),
			groupBy: tx.matches.groupBy.bind(tx.matches),
		},
		innings: {
			findMany: tx.innings.findMany.bind(tx.innings),
			findFirst: tx.innings.findFirst.bind(tx.innings),
			findFirstOrThrow: tx.innings.findFirstOrThrow.bind(tx.innings),
			findUnique: tx.innings.findUnique.bind(tx.innings),
			findUniqueOrThrow: tx.innings.findUniqueOrThrow.bind(tx.innings),
			count: tx.innings.count.bind(tx.innings),
			aggregate: tx.innings.aggregate.bind(tx.innings),
			groupBy: tx.innings.groupBy.bind(tx.innings),
		},
		batters: {
			findMany: tx.batters.findMany.bind(tx.batters),
			findFirst: tx.batters.findFirst.bind(tx.batters),
			findFirstOrThrow: tx.batters.findFirstOrThrow.bind(tx.batters),
			findUnique: tx.batters.findUnique.bind(tx.batters),
			findUniqueOrThrow: tx.batters.findUniqueOrThrow.bind(tx.batters),
			count: tx.batters.count.bind(tx.batters),
			aggregate: tx.batters.aggregate.bind(tx.batters),
			groupBy: tx.batters.groupBy.bind(tx.batters),
		},
		bowlers: {
			findMany: tx.bowlers.findMany.bind(tx.bowlers),
			findFirst: tx.bowlers.findFirst.bind(tx.bowlers),
			findFirstOrThrow: tx.bowlers.findFirstOrThrow.bind(tx.bowlers),
			findUnique: tx.bowlers.findUnique.bind(tx.bowlers),
			findUniqueOrThrow: tx.bowlers.findUniqueOrThrow.bind(tx.bowlers),
			count: tx.bowlers.count.bind(tx.bowlers),
			aggregate: tx.bowlers.aggregate.bind(tx.bowlers),
			groupBy: tx.bowlers.groupBy.bind(tx.bowlers),
		},
		fielders: {
			findMany: tx.fielders.findMany.bind(tx.fielders),
			findFirst: tx.fielders.findFirst.bind(tx.fielders),
			findFirstOrThrow: tx.fielders.findFirstOrThrow.bind(tx.fielders),
			findUnique: tx.fielders.findUnique.bind(tx.fielders),
			findUniqueOrThrow: tx.fielders.findUniqueOrThrow.bind(tx.fielders),
			count: tx.fielders.count.bind(tx.fielders),
			aggregate: tx.fielders.aggregate.bind(tx.fielders),
			groupBy: tx.fielders.groupBy.bind(tx.fielders),
		},
		records: {
			findMany: tx.records.findMany.bind(tx.records),
			findFirst: tx.records.findFirst.bind(tx.records),
			findFirstOrThrow: tx.records.findFirstOrThrow.bind(tx.records),
			findUnique: tx.records.findUnique.bind(tx.records),
			findUniqueOrThrow: tx.records.findUniqueOrThrow.bind(tx.records),
			count: tx.records.count.bind(tx.records),
			aggregate: tx.records.aggregate.bind(tx.records),
			groupBy: tx.records.groupBy.bind(tx.records),
		},
	};
};

const compilePrismaScript = (rawQuery: string): vm.Script => {
	const trimmed = rawQuery.replace(/;+\s*$/, "").trim();

	try {
		return new vm.Script(`(async () => (\n${trimmed}\n))()`);
	} catch {
		return new vm.Script(`(async () => {\n${rawQuery}\n})()`);
	}
};

export const adminRouter = router({
	runQuery: adminProcedure.input(runQueryInputSchema).mutation(async ({ input }) => {
		const script = compilePrismaScript(input.query);
		const startedAt = performance.now();

		try {
			const rawResult = await db.$transaction(async (tx) => {
				await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");
				await tx.$executeRawUnsafe(`SET LOCAL statement_timeout = '${EXECUTION_TIMEOUT_MS}'`);

				const sandbox = vm.createContext({ db: createReadOnlyDb(tx) });

				return await script.runInContext(sandbox, { timeout: EXECUTION_TIMEOUT_MS });
			});

			const durationMs = Math.round(performance.now() - startedAt);
			const parsedTable = tableResultSchema.safeParse(rawResult);

			if (parsedTable.success && parsedTable.data.length > 0) {
				const allRows = parsedTable.data;
				const truncated = allRows.length > MAX_ROWS;
				const rows = truncated ? allRows.slice(0, MAX_ROWS) : allRows;
				const columns = rows[0] ? Object.keys(rows[0]) : [];

				return {
					kind: "table" as const,
					columns,
					rows,
					rowCount: rows.length,
					totalRowCount: allRows.length,
					truncated,
					durationMs,
				};
			}

			return {
				kind: "json" as const,
				value: jsonStringSchema.parse(rawResult),
				durationMs,
			};
		} catch (error) {
			const message = error instanceof Error ? error.message : "Failed to execute Prisma query.";
			throw new TRPCError({ code: "BAD_REQUEST", message });
		}
	}),
});
