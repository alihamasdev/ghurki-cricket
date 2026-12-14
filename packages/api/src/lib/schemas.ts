import { z } from "zod";

import { groupFilters } from "./filters";

export const MAX_LIMIT = 50;

export const groupSchema = z.object({
	group: z
		.enum([...groupFilters, "all"])
		.optional()
		.catch("core"),
});

export type GroupSchema = z.infer<typeof groupSchema>;

export const overSchema = z.object({
	overs: z.coerce.number().optional().catch(undefined),
});

export const dateSchema = z.object({
	rivalry: z.string().optional().catch(undefined),
	starts: z.iso.date().optional().catch(undefined),
	ends: z.iso.date().optional().catch(undefined),
	date: z.iso.date().optional().catch(undefined),
});

export type DateSchema = z.infer<typeof dateSchema>;

export const statSchema = dateSchema.extend(groupSchema.shape);

export type StatSchema = z.infer<typeof statSchema>;

export const expenseSchema = dateSchema.pick({ starts: true, ends: true });

export const matchSchema = dateSchema.extend({
	...overSchema.shape,
	potm: z.string().optional().catch(undefined),
});

export const matchListSchema = matchSchema.extend({
	cursor: z.coerce.number().int().positive().optional().catch(undefined),
	limit: z.coerce.number().int().positive().max(MAX_LIMIT).optional().catch(undefined),
});

export const teamRunsSchema = overSchema.extend({
	each: z.boolean().optional().catch(undefined),
	limit: z.coerce.number().int().positive().max(MAX_LIMIT).optional().catch(undefined),
});

export const compareTeamSchema = dateSchema.omit({ starts: true, ends: true }).extend({
	...overSchema.shape,
});

export const comparePlayerSchema = dateSchema.pick({ rivalry: true }).extend({
	player1: z.string().optional().catch(undefined),
	player2: z.string().optional().catch(undefined),
});

export const playerSchema = z.object({
	currentName: z.string().trim().min(1, "Current player name is required"),
	name: z.string().trim().min(1, "Player name is required").max(80, "Player name is too long"),
	group: z.enum(groupFilters),
	role: z.string().trim().min(1, "Role is required").max(80, "Role is too long"),
	avatar: z.string().nullable().optional(),
});
