import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth")({
	beforeLoad: async ({ context }) => {
		const user = await context.queryClient.query(context.trpc.auth.me.queryOptions());

		if (!user) {
			throw redirect({ to: "/" });
		}

		return { user };
	},
	component: () => <Outlet />,
});
