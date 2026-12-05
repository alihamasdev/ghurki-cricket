import { publicProcedure, router } from "../index";

export const authRouter = router({
	me: publicProcedure.query(({ ctx }) => ctx.user),
});
