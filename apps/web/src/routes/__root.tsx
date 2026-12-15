import { type QueryClient } from "@tanstack/react-query";
import { HeadContent, Link, Outlet, createRootRouteWithContext, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { AppSidebar } from "@/components/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { isDesktopApp } from "@/lib/desktop";
import { seo } from "@/lib/seo";
import { onAuthStateChange } from "@/lib/supabase/auth";
import { type trpc } from "@/utils/trpc";

import "../index.css";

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

		const isDesktop = isDesktopApp();

		useEffect(() => {
			return onAuthStateChange(() => {
				void queryClient.invalidateQueries({ queryKey: trpc.auth.me.queryKey() }).then(() => {
					void router.invalidate();
				});
			});
		}, [queryClient, router, trpc]);

		return (
			<TooltipProvider>
				<HeadContent />
				<SidebarProvider>
					<AppSidebar />
					{/* oxlint-disable-next-line shadcn/no-restyle */}
					<SidebarInset className="space-y-4 *:mx-4">
						<Outlet />
						{!isDesktop && (
							<footer className="mx-0! mt-auto flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-xs text-muted-foreground">
								<p>&copy; {new Date().getFullYear()} Ghurki Cricket. All rights reserved.</p>
								<nav aria-label="Legal" className="flex items-center gap-4">
									<Link to="/privacy-policy" className="transition-colors hover:text-foreground">
										Privacy Policy
									</Link>
									<Link to="/terms-of-service" className="transition-colors hover:text-foreground">
										Terms of Service
									</Link>
								</nav>
							</footer>
						)}
					</SidebarInset>
				</SidebarProvider>
			</TooltipProvider>
		);
	},
});
