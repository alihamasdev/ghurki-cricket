import { useEffect, useEffectEvent } from "react";

type KeyboardShortcutOptions = {
	key: string;
	metaOrCtrl?: boolean;
	shift?: boolean;
	alt?: boolean;
	enabled?: boolean;
	preventDefault?: boolean;
};

export function useKeyboardShortcut(
	{ key, metaOrCtrl = true, shift = false, alt = false, enabled = true, preventDefault = true }: KeyboardShortcutOptions,
	onTrigger: (event: KeyboardEvent) => void,
) {
	const handleTrigger = useEffectEvent(onTrigger);

	useEffect(() => {
		if (!enabled) {
			return;
		}

		const normalizedKey = key.toLowerCase();

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key.toLowerCase() !== normalizedKey) {
				return;
			}

			if ((event.metaKey || event.ctrlKey) !== metaOrCtrl) {
				return;
			}

			if (event.shiftKey !== shift || event.altKey !== alt) {
				return;
			}

			if (preventDefault) {
				event.preventDefault();
			}

			handleTrigger(event);
		};

		window.addEventListener("keydown", handleKeyDown);

		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [alt, enabled, key, metaOrCtrl, preventDefault, shift]);
}
