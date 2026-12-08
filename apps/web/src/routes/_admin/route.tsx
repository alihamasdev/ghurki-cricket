import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_admin")({
	beforeLoad: async ({ context }) => {
		const user = await context.queryClient.query(context.trpc.auth.me.queryOptions());

		if (!user || user.role !== "admin") {
			throw redirect({ to: "/" });
		}

		return { user };
	},
	component: () => <Outlet />,
});
