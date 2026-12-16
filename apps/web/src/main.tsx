import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import { createRoot } from "react-dom/client";

import { PageError } from "@/components/page-layout";
import { routeTree } from "@/routeTree.gen";
import { queryClient, trpc } from "@/utils/trpc";

const router = createRouter({
	routeTree,
	defaultPreload: "intent",
	scrollRestoration: true,
	context: { trpc, queryClient },
	Wrap: function WrapComponent({ children }: { children: React.ReactNode }) {
		return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
	},
	defaultErrorComponent: () => <PageError className="h-dvh" />,
});

declare module "@tanstack/react-router" {
	interface Register {
		router: typeof router;
	}
}

const rootElement = document.getElementById("app");

if (!rootElement) {
	throw new Error("Root element not found");
}

const root = createRoot(rootElement);

root.render(<RouterProvider router={router} />);

const dismissSplash = () => {
	const splash = document.getElementById("app-splash");

	if (!splash) {
		return;
	}

	if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
		splash.remove();

		return;
	}

	requestAnimationFrame(() => {
		splash.setAttribute("data-hidden", "true");
		splash.addEventListener("transitionend", () => splash.remove(), { once: true });
		window.setTimeout(() => splash.remove(), 400);
	});
};

dismissSplash();
