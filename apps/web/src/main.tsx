import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import { createRoot } from "react-dom/client";

import { PageError } from "@/components/layout/page-layout";
import { isDesktopApp } from "@/lib/desktop";
import { routeTree } from "@/routeTree.gen";
import { queryClient, trpc } from "@/utils/trpc";

// Minimum time (ms) the splash screen stays visible in the desktop app so the launch feels intentional
// instead of flashing instantaneously from local assets.
const DESKTOP_SPLASH_MIN_MS = 600;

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
	// SAFETY: TypeScript module augmentation requires `interface` for declaration merging with `@tanstack/react-router`'s `Register`.
	// oxlint-disable-next-line typescript/consistent-type-definitions
	interface Register {
		router: typeof router;
	}
}

/** Checks whether an ancestor element can still scroll vertically in the wheel direction. */
const canScrollVertically = (element: HTMLElement, deltaY: number) => {
	if (element.scrollHeight <= element.clientHeight) {
		return false;
	}

	const { overflowY } = window.getComputedStyle(element);

	if (overflowY !== "auto" && overflowY !== "scroll") {
		return false;
	}

	return deltaY > 0 ? element.scrollTop + element.clientHeight < element.scrollHeight - 1 : element.scrollTop > 0;
};

const nextFrame = () =>
	new Promise<void>((resolve) => {
		requestAnimationFrame(() => resolve());
	});

const rootElement = document.getElementById("app");

if (!rootElement) {
	throw new Error("Root element not found");
}

// Forward wheel events on #app (header, 8px inset margins, and non-overflowing sidebar)
// to SidebarInset so scrolling works anywhere in the window while keeping the shell fixed.
(() => {
	rootElement.addEventListener(
		"wheel",
		(event) => {
			if (event.ctrlKey || event.deltaY === 0 || !(event.target instanceof Node)) {
				return;
			}

			const inset = rootElement.querySelector<HTMLElement>('[data-slot="sidebar-inset"]');

			// Let SidebarInset handle its own native scrolling when the pointer is already inside it.
			if (!inset || inset.contains(event.target)) {
				return;
			}

			// Let inner scrollable elements (such as an overflowing SidebarContent) scroll first.
			let node: HTMLElement | null = event.target instanceof HTMLElement ? event.target : event.target.parentElement;

			while (node && node !== rootElement) {
				if (canScrollVertically(node, event.deltaY)) {
					return;
				}

				node = node.parentElement;
			}

			let deltaY = event.deltaY;

			if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
				deltaY *= 16;
			} else if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
				deltaY *= inset.clientHeight;
			}

			inset.scrollTop += deltaY;
		},
		{ passive: true },
	);
})();

// Disable pinch-to-zoom gestures in the desktop shell so trackpad pinching doesn't zoom the app UI.
if (__IS_DESKTOP__ !== false && isDesktopApp()) {
	const preventGesture = (event: Event) => {
		event.preventDefault();
	};

	window.addEventListener(
		"wheel",
		(event) => {
			if (event.ctrlKey) {
				event.preventDefault();
			}
		},
		{ passive: false },
	);

	// WebKit/WKWebView fires proprietary gesture events for trackpad pinch-to-zoom.
	window.addEventListener("gesturestart", preventGesture, { passive: false });
	window.addEventListener("gesturechange", preventGesture, { passive: false });
	window.addEventListener("gestureend", preventGesture, { passive: false });
}

const root = createRoot(rootElement);

root.render(<RouterProvider router={router} />);

// Dismiss the inline HTML splash only after the initial route chunk has loaded and painted
// behind it, preventing a blank white flash between splash fade-out and first render.
void (async () => {
	const splash = document.getElementById("app-splash");

	if (!splash) {
		return;
	}

	try {
		await router.load();
	} catch {
		// Error boundary handles route failures; still dismiss the splash so the error UI is visible.
	}

	// Wait two frames so React commits the rendered shell and the browser paints it behind the splash.
	await nextFrame();
	await nextFrame();

	if (__IS_DESKTOP__ !== false && isDesktopApp()) {
		const remaining = DESKTOP_SPLASH_MIN_MS - performance.now();

		if (remaining > 0) {
			await new Promise<void>((resolve) => {
				window.setTimeout(resolve, remaining);
			});
		}
	}

	if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
		splash.remove();

		return;
	}

	splash.setAttribute("data-hidden", "true");
	splash.addEventListener("transitionend", () => splash.remove(), { once: true });
	window.setTimeout(() => splash.remove(), 400);
})();
