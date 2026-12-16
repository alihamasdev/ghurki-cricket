import type { IconDefinition, IconNodeAttributes } from "@ghurki-cricket/icons";
import { useContext, type ReactElement } from "react";
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Polyline, Rect, type SvgProps } from "react-native-svg";

import { IconContext } from "./context";

export type IconProps = SvgProps & {
	color?: string;
	size?: number | string;
	strokeWidth?: number | string;
};

export type Icon = {
	(props: IconProps): ReactElement;
	displayName?: string;
};

function resolveChildAttrs(attrs: IconNodeAttributes, color: string): IconNodeAttributes {
	const resolved: IconNodeAttributes = {};

	for (const [key, value] of Object.entries(attrs)) {
		if ((key === "fill" || key === "stroke") && value === "currentColor") {
			resolved[key] = color;
		} else {
			resolved[key] = value;
		}
	}

	return resolved;
}

function renderSvgNode(tag: string, attrs: IconNodeAttributes, key: number, color: string): ReactElement {
	const resolved = resolveChildAttrs(attrs, color);

	switch (tag.toLowerCase()) {
		case "circle":
			return <Circle key={key} {...resolved} />;
		case "ellipse":
			return <Ellipse key={key} {...resolved} />;
		case "rect":
			return <Rect key={key} {...resolved} />;
		case "line":
			return <Line key={key} {...resolved} />;
		case "polyline":
			return <Polyline key={key} {...resolved} />;
		case "polygon":
			return <Polygon key={key} {...resolved} />;
		case "g":
			return <G key={key} {...resolved} />;
		default:
			return <Path key={key} {...resolved} />;
	}
}

export function createIcon(iconName: string, definition: IconDefinition): Icon {
	const Component: Icon = ({ color, size, strokeWidth, children, ...rest }: IconProps) => {
		const context = useContext(IconContext);

		const finalColor = color ?? context.color ?? "currentColor";
		const finalSize = size ?? context.size ?? 24;
		const finalStrokeWidth = strokeWidth ?? context.strokeWidth ?? 1.5;

		if (definition.variant === "fill") {
			return (
				<Svg width={finalSize} height={finalSize} viewBox="0 0 24 24" fill={finalColor} {...rest}>
					{definition.nodes.map(([tag, attrs], idx) => renderSvgNode(tag, attrs, idx, finalColor))}
					{children}
				</Svg>
			);
		}

		return (
			<Svg
				width={finalSize}
				height={finalSize}
				viewBox="0 0 24 24"
				fill="none"
				stroke={finalColor}
				strokeWidth={finalStrokeWidth}
				strokeLinecap="round"
				strokeLinejoin="round"
				{...rest}
			>
				{definition.nodes.map(([tag, attrs], idx) => renderSvgNode(tag, attrs, idx, finalColor))}
				{children}
			</Svg>
		);
	};

	Component.displayName = iconName;

	return Component;
}
