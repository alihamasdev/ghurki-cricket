import type { QueryClient } from "@tanstack/react-query";
import { HeadContent, Outlet, createRootRouteWithContext, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { AppSidebar } from "@/components/app-sidebar";
import { Header } from "@/components/layout/header";
import { SidebarInset, SidebarProvider, SidebarWrapper } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { seo } from "@/lib/seo";

import "../index.css";
import { onAuthStateChange } from "@/lib/supabase/auth";
import type { trpc } from "@/utils/trpc";

type RouterContext = {
	trpc: typeof trpc;
	queryClient: QueryClient;
};

export const Route = createRootRouteWithContext<RouterContext>()({
	head: () => ({
		meta: [{ charSet: "utf-8" }, { name: "viewport", content: "width=device-width, initial-scale=1" }, ...seo().meta],
	}),
	component: () => {
		const router = useRouter();
		const { queryClient, trpc } = Route.useRouteContext();

		useEffect(() => {
			return onAuthStateChange(() => {
				void queryClient.invalidateQueries({ queryKey: trpc.auth.me.queryKey() }).then(() => {
					void router.invalidate();
				});
			});
		}, [queryClient, router, trpc]);

		return (
			<SidebarProvider>
				<TooltipProvider>
					<HeadContent />
					<Header />
					<SidebarWrapper>
						<AppSidebar />
						{/* oxlint-disable-next-line shadcn/no-restyle */}
						<SidebarInset className="space-y-4 rounded-t-lg px-4 py-3">
							<Outlet />
						</SidebarInset>
					</SidebarWrapper>
				</TooltipProvider>
			</SidebarProvider>
		);
	},
});
