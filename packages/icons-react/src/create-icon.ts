import type { IconDefinition } from "@ghurki-cricket/icons";
import { createElement, useContext, type ComponentPropsWithRef, type ReactElement } from "react";

import { IconContext } from "./context";

export type IconProps = ComponentPropsWithRef<"svg"> & {
	color?: string;
	size?: number | string;
	strokeWidth?: number | string;
};

export type Icon = {
	(props: IconProps): ReactElement;
	displayName?: string;
};

export function createIcon(iconName: string, definition: IconDefinition): Icon {
	const Component: Icon = (props: IconProps) => {
		const context = useContext(IconContext);

		const { color, size, strokeWidth, className, children, ...rest } = props;

		const finalColor = color ?? context.color ?? "currentColor";
		const finalSize = size ?? context.size ?? 24;
		const finalStrokeWidth = strokeWidth ?? context.strokeWidth ?? 1.5;
		const finalClassName = [context.className, className].filter(Boolean).join(" ") || undefined;

		const variantProps =
			definition.variant === "outline"
				? {
						fill: "none",
						stroke: finalColor,
						strokeWidth: finalStrokeWidth,
						strokeLinecap: "round" as const,
						strokeLinejoin: "round" as const,
					}
				: {
						fill: finalColor,
					};

		return createElement(
			"svg",
			{
				xmlns: "http://www.w3.org/2000/svg",
				width: finalSize,
				height: finalSize,
				viewBox: "0 0 24 24",
				className: finalClassName,
				...variantProps,
				...rest,
			},
			...definition.nodes.map(([tag, attrs], idx) => createElement(tag, { key: idx, ...attrs })),
			...(Array.isArray(children) ? children : [children]),
		);
	};

	Component.displayName = iconName;

	return Component;
}
