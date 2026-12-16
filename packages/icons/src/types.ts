export type IconVariant = "outline" | "fill";

export type IconNodeAttributes = Record<string, string | number>;

export type IconNodeElement = [tag: string, attrs: IconNodeAttributes];

export type IconNode = IconNodeElement[];

export type IconDefinition = {
	variant: IconVariant;
	nodes: IconNode;
};
