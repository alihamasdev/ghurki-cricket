import { router } from "../index";
import { adminRouter } from "./admin";
import { attendanceRouter } from "./attendance";
import { authRouter } from "./auth";
import { battingRouter } from "./batting";
import { bowlingRouter } from "./bowling";
import { expenseRouter } from "./expense";
import { fieldingRouter } from "./fielding";
import { filtersRouter } from "./filters";
import { matchesRouter } from "./matches";
import { playerRouter } from "./players";
import { potmRouter } from "./potm";
import { teamsRouter } from "./teams";

export const appRouter = router({
	admin: adminRouter,
	auth: authRouter,
	matches: matchesRouter,
	teams: teamsRouter,
	players: playerRouter,
	attendance: attendanceRouter,
	batting: battingRouter,
	bowling: bowlingRouter,
	fielding: fieldingRouter,
	potm: potmRouter,
	expense: expenseRouter,
	filters: filtersRouter,
});

export type AppRouter = typeof appRouter;
