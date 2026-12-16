import * as cheerio from "cheerio";
import fs from "node:fs/promises";
import path from "node:path";

import { formatSvgs, type IconVariant } from "./format-svg";
import { lintSvgs } from "./lint-svg";

const CORE_DIR = path.resolve(import.meta.dirname, "..");
const PACKAGES_DIR = path.resolve(CORE_DIR, "..");
const ICONS_ROOT_DIR = path.join(CORE_DIR, "svg");
const REACT_DIR = path.join(PACKAGES_DIR, "icons-react");
const RN_DIR = path.join(PACKAGES_DIR, "icons-react-native");

const VARIANTS: IconVariant[] = ["outline", "fill"];

function mapAttributeName(attr: string): string {
	switch (attr) {
		case "fill-rule":
			return "fillRule";
		case "clip-rule":
			return "clipRule";
		case "stroke-width":
			return "strokeWidth";
		case "stroke-linecap":
			return "strokeLinecap";
		case "stroke-linejoin":
			return "strokeLinejoin";
		case "stroke-miterlimit":
			return "strokeMiterlimit";
		case "stroke-dasharray":
			return "strokeDasharray";
		case "stroke-dashoffset":
			return "strokeDashoffset";
		case "stroke-opacity":
			return "strokeOpacity";
		case "fill-opacity":
			return "fillOpacity";
		case "stop-color":
			return "stopColor";
		case "stop-opacity":
			return "stopOpacity";
		default:
			return attr;
	}
}

function toPascalCase(str: string): string {
	return str
		.split(/[-_]+/)
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join("");
}

function toCamelCase(str: string): string {
	const pascal = toPascalCase(str);

	return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

type ParsedIcon = {
	id: string;
	variant: IconVariant;
	componentName: string;
	definitionExportName: string;
	nodes: Array<[string, Record<string, string | number>]>;
};

async function parseSvgFile(filePath: string, variant: IconVariant): Promise<ParsedIcon> {
	const rawSvg = await fs.readFile(filePath, "utf-8");
	const baseName = path.basename(filePath, ".svg");

	const $ = cheerio.load(rawSvg, { xmlMode: true });
	const svg = $("svg");

	const nodes: Array<[string, Record<string, string | number>]> = [];

	svg.children().each((_, elem) => {
		if (elem.type !== "tag") return;
		const tagName = elem.tagName.toLowerCase();

		if (tagName === "title" || tagName === "desc" || tagName === "metadata") return;

		const attribs: Record<string, string | number> = {};

		for (const [key, value] of Object.entries(elem.attribs)) {
			if (key === "xmlns" || key === "class") continue;
			const mappedKey = mapAttributeName(key);
			attribs[mappedKey] = value;
		}

		nodes.push([tagName, attribs]);
	});

	const pascalBase = toPascalCase(baseName);
	const componentName = `${pascalBase}Icon`;
	const definitionExportName = `${toCamelCase(pascalBase)}IconDefinition`;

	return {
		id: baseName,
		variant,
		componentName,
		definitionExportName,
		nodes,
	};
}

async function resetDir(dirPath: string) {
	await fs.rm(dirPath, { recursive: true, force: true });
	await fs.mkdir(dirPath, { recursive: true });
}

async function main() {
	console.log("🧹 Step 1: Formatting, normalizing, and centering SVGs in icons/...");
	await formatSvgs();

	console.log("\n🛡️ Step 2: Linting SVGs against strict design & centering rules...");
	const lintPassed = await lintSvgs();

	if (!lintPassed) {
		console.error("\n❌ Aborting icon generation due to lint errors.");
		process.exit(1);
	}

	console.log("\n🚀 Step 3: Generating @ghurki-cricket icon packages...");

	const icons: ParsedIcon[] = [];

	for (const variant of VARIANTS) {
		const variantDir = path.join(ICONS_ROOT_DIR, variant);
		const files = (await fs.readdir(variantDir)).filter((f) => f.endsWith(".svg"));

		for (const file of files) {
			const parsed = await parseSvgFile(path.join(variantDir, file), variant);
			icons.push(parsed);
		}
	}

	icons.sort((a, b) => a.id.localeCompare(b.id));
	console.log(`📦 Found ${icons.length} icon(s): ${icons.map((i) => i.componentName).join(", ")}`);

	const coreIconsDir = path.join(CORE_DIR, "src", "icons");
	const reactIconsDir = path.join(REACT_DIR, "src", "icons");
	const rnIconsDir = path.join(RN_DIR, "src", "icons");

	await resetDir(coreIconsDir);
	await resetDir(reactIconsDir);
	await resetDir(rnIconsDir);

	// 1. Generate @ghurki-cricket/icons (core)
	for (const icon of icons) {
		const definition = {
			variant: icon.variant,
			nodes: icon.nodes,
		};

		const coreContent = `import type { IconDefinition } from "../types";\n\nexport const ${icon.definitionExportName}: IconDefinition = ${JSON.stringify(definition, null, "\t")};\n`;
		await fs.writeFile(path.join(coreIconsDir, `${icon.id}.ts`), coreContent);
	}

	const coreIndexContent = `${icons.map((i) => `export { ${i.definitionExportName} } from "./${i.id}";`).join("\n")}\n`;
	await fs.writeFile(path.join(coreIconsDir, "index.ts"), coreIndexContent);

	// 2. Generate @ghurki-cricket/icons-react
	for (const icon of icons) {
		const reactContent = `import { ${icon.definitionExportName} } from "@ghurki-cricket/icons";\n\nimport { createIcon, type Icon } from "../create-icon";\n\nexport const ${icon.componentName}: Icon = createIcon("${icon.componentName}", ${icon.definitionExportName});\n`;
		await fs.writeFile(path.join(reactIconsDir, `${icon.id}.ts`), reactContent);
	}

	const reactIconsIndexContent = `${icons.map((i) => `export { ${i.componentName} } from "./${i.id}";`).join("\n")}\n`;
	await fs.writeFile(path.join(reactIconsDir, "index.ts"), reactIconsIndexContent);

	// 3. Generate @ghurki-cricket/icons-react-native
	for (const icon of icons) {
		const rnContent = `import { ${icon.definitionExportName} } from "@ghurki-cricket/icons";\n\nimport { createIcon, type Icon } from "../create-icon";\n\nexport const ${icon.componentName}: Icon = createIcon("${icon.componentName}", ${icon.definitionExportName});\n`;
		await fs.writeFile(path.join(rnIconsDir, `${icon.id}.tsx`), rnContent);
	}

	const rnIconsIndexContent = `${icons.map((i) => `export { ${i.componentName} } from "./${i.id}";`).join("\n")}\n`;
	await fs.writeFile(path.join(rnIconsDir, "index.ts"), rnIconsIndexContent);

	console.log("✅ Successfully generated @ghurki-cricket/icons, @ghurki-cricket/icons-react, and @ghurki-cricket/icons-react-native!");
}

main().catch((err) => {
	console.error("Generation failed:", err);
	process.exit(1);
});
