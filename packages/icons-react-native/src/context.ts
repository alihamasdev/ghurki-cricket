import { createContext, createElement, useContext, useMemo, type ReactNode } from "react";

export type IconConfig = {
	color?: string;
	size?: number | string;
	strokeWidth?: number | string;
};

export const IconContext = createContext<IconConfig>({
	color: "currentColor",
	size: 24,
	strokeWidth: 1.5,
});

export type IconProviderProps = IconConfig & {
	value?: IconConfig;
	children: ReactNode;
};

export function IconProvider({ value, children, color, size, strokeWidth }: IconProviderProps) {
	const parent = useContext(IconContext);

	const merged = useMemo(() => {
		const inline: IconConfig = {};

		if (color !== undefined) inline.color = color;

		if (size !== undefined) inline.size = size;

		if (strokeWidth !== undefined) inline.strokeWidth = strokeWidth;

		return {
			...parent,
			...inline,
			...value,
		};
	}, [parent, value, color, size, strokeWidth]);

	return createElement(IconContext.Provider, { value: merged }, children);
}

export function useIconContext(): IconConfig {
	return useContext(IconContext);
}
