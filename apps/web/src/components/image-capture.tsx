import { domToBlob } from "modern-screenshot";
import { useRef } from "react";

import { useKeyboardShortcut } from "@/hooks/use-keyboard-shortcut";

type ImageCaptureProps = React.PropsWithChildren & {
	width?: number;
};

export function ImageCapture({ width = 50, children }: ImageCaptureProps) {
	const contentRef = useRef<HTMLDivElement>(null);

	const handleCopyScreenshot = async () => {
		const node = contentRef.current;

		if (!node) return;
		const originalWidth = node.style.width;
		const firstChild = node.firstElementChild;
		const child = firstChild instanceof HTMLElement ? firstChild : null;
		const originalRadius = child?.style.borderRadius ?? "";

		try {
			node.style.width = `${width}%`;

			if (child) {
				child.style.borderRadius = "0px";
			}

			void node.offsetWidth;
			const blob = await domToBlob(node, { scale: 2, quality: 1 });

			if (blob) {
				await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
			}
		} catch (error) {
			console.error("Failed to copy screenshot to clipboard:", error);
		} finally {
			node.style.width = originalWidth;

			if (child) {
				child.style.borderRadius = originalRadius;
			}
		}
	};

	useKeyboardShortcut({ key: "k", shift: true }, () => {
		void handleCopyScreenshot();
	});

	return (
		<section data-slot="image-capture" ref={contentRef} className="w-full bg-background">
			{children}
		</section>
	);
}
