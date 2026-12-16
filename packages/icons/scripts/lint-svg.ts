import * as cheerio from "cheerio";
import fs from "node:fs/promises";
import path from "node:path";

import type { IconVariant } from "./format-svg";
import { getSvgBoundingBox } from "./geometry";

const PACKAGE_DIR = path.resolve(import.meta.dirname, "..");
const ICONS_ROOT_DIR = path.join(PACKAGE_DIR, "svg");
const VARIANTS: IconVariant[] = ["outline", "fill"];

const ALLOWED_OUTLINE_ROOT_ATTRS = new Set(["xmlns", "viewbox", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin"]);

const ALLOWED_FILL_ROOT_ATTRS = new Set(["xmlns", "viewbox", "fill"]);

const ALLOWED_TAGS = new Set(["path", "circle", "ellipse", "rect", "line", "polyline", "polygon", "g"]);

const ALLOWED_CHILD_ATTRS = new Set([
	"d",
	"cx",
	"cy",
	"r",
	"rx",
	"ry",
	"x",
	"y",
	"width",
	"height",
	"points",
	"x1",
	"y1",
	"x2",
	"y2",
	"fill",
	"stroke",
	"fill-rule",
	"clip-rule",
]);

const FILL_MAX_CENTER_DRIFT = 0.25;
const OUTLINE_MAX_CENTER_DRIFT = 1.0;

type LintError = {
	file: string;
	message: string;
};

export async function lintSvgFile(filePath: string, variant: IconVariant): Promise<LintError[]> {
	const errors: LintError[] = [];
	const fileName = path.basename(filePath);
	const label = `${variant}/${fileName}`;
	const raw = await fs.readFile(filePath, "utf-8");

	if (!/^[a-z0-9]+(-[a-z0-9]+)*\.svg$/.test(fileName)) {
		errors.push({
			file: label,
			message: `Filename must be lowercase kebab-case (e.g. "camera-plus.svg"). Found "${fileName}".`,
		});
	}

	const $ = cheerio.load(raw, { xmlMode: true });
	const svg = $("svg");

	if (svg.length === 0) {
		errors.push({ file: label, message: "Missing root <svg> element." });

		return errors;
	}

	const viewBox = svg.attr("viewBox") ?? svg.attr("viewbox");

	if (viewBox !== "0 0 24 24") {
		errors.push({
			file: label,
			message: `Invalid viewBox: "${viewBox}". Must be exactly "0 0 24 24".`,
		});
	}

	if (svg.attr("width") !== undefined || svg.attr("height") !== undefined) {
		errors.push({
			file: label,
			message: 'Forbidden fixed "width" or "height" on root <svg>. Size must be dynamic via props.',
		});
	}

	const allowedRoot = variant === "outline" ? ALLOWED_OUTLINE_ROOT_ATTRS : ALLOWED_FILL_ROOT_ATTRS;
	const rootAttribs = svg.attr() ?? {};

	for (const attr of Object.keys(rootAttribs)) {
		if (!allowedRoot.has(attr.toLowerCase())) {
			errors.push({
				file: label,
				message: `Forbidden attribute "${attr}" on <svg> for ${variant} icon.`,
			});
		}
	}

	if (variant === "outline") {
		if (svg.attr("fill") !== "none") {
			errors.push({ file: label, message: `Outline icon must specify fill="none" on <svg>.` });
		}

		if (svg.attr("stroke") !== "currentColor") {
			errors.push({ file: label, message: `Outline icon must specify stroke="currentColor" on <svg>.` });
		}

		if (svg.attr("stroke-width") !== "1.5") {
			errors.push({ file: label, message: `Outline icon must specify stroke-width="1.5" on <svg>.` });
		}
	} else {
		if (svg.attr("fill") !== "currentColor") {
			errors.push({ file: label, message: `Fill icon must specify fill="currentColor" on <svg>.` });
		}
	}

	svg.find("*").each((_, elem) => {
		if (elem.type !== "tag") return;
		const tagName = elem.tagName.toLowerCase();

		if (!ALLOWED_TAGS.has(tagName)) {
			errors.push({
				file: label,
				message: `Forbidden child element <${tagName}>. Only vector primitives (${Array.from(ALLOWED_TAGS).join(", ")}) are allowed.`,
			});

			return;
		}

		for (const [attr, val] of Object.entries(elem.attribs)) {
			const lowerAttr = attr.toLowerCase();

			if (!ALLOWED_CHILD_ATTRS.has(lowerAttr)) {
				errors.push({
					file: label,
					message: `Forbidden attribute "${attr}='${val}'" on <${tagName}>.`,
				});
			}

			if (lowerAttr === "fill" && val !== "currentColor" && val !== "none") {
				errors.push({
					file: label,
					message: `Invalid child fill="${val}" on <${tagName}>. Only "currentColor" or "none" allowed.`,
				});
			}

			if (lowerAttr === "stroke" && val !== "currentColor" && val !== "none") {
				errors.push({
					file: label,
					message: `Invalid child stroke="${val}" on <${tagName}>. Only "currentColor" or "none" allowed.`,
				});
			}
		}
	});

	const bbox = getSvgBoundingBox($);

	if (!bbox) {
		errors.push({ file: label, message: "Icon has no measurable vector geometry." });
	} else {
		const maxDrift = variant === "fill" ? FILL_MAX_CENTER_DRIFT : OUTLINE_MAX_CENTER_DRIFT;
		const driftX = Math.abs(bbox.centerX - 12);
		const driftY = Math.abs(bbox.centerY - 12);

		if (driftX > maxDrift || driftY > maxDrift) {
			errors.push({
				file: label,
				message: `Icon is off-center: geometric center is (${bbox.centerX.toFixed(2)}, ${bbox.centerY.toFixed(2)}) instead of (12, 12).`,
			});
		}

		if (bbox.minX < -0.5 || bbox.minY < -0.5 || bbox.maxX > 24.5 || bbox.maxY > 24.5) {
			errors.push({
				file: label,
				message: `Icon geometry overflows 24x24 viewBox: [${bbox.minX.toFixed(2)}, ${bbox.minY.toFixed(2)}, ${bbox.maxX.toFixed(2)}, ${bbox.maxY.toFixed(2)}].`,
			});
		}
	}

	return errors;
}

export async function lintSvgs(): Promise<boolean> {
	console.log("🔍 Linting SVG icons in icons/ against strict design & centering rules...");

	let fileCount = 0;
	const seenNames = new Map<string, IconVariant>();
	const allErrors: LintError[] = [];

	for (const variant of VARIANTS) {
		const variantDir = path.join(ICONS_ROOT_DIR, variant);
		const files = (await fs.readdir(variantDir)).filter((f) => f.endsWith(".svg")).sort();

		for (const file of files) {
			fileCount += 1;
			const baseName = path.basename(file, ".svg");
			const existing = seenNames.get(baseName);

			if (existing) {
				allErrors.push({
					file: `${variant}/${file}`,
					message: `Duplicate icon name "${baseName}" already exists in ${existing}/.`,
				});
			} else {
				seenNames.set(baseName, variant);
			}

			const errors = await lintSvgFile(path.join(variantDir, file), variant);
			allErrors.push(...errors);
		}
	}

	if (allErrors.length > 0) {
		console.error(`\n❌ Found ${allErrors.length} lint error(s) across ${fileCount} icon(s):\n`);

		for (const err of allErrors) {
			console.error(`  • [${err.file}]: ${err.message}`);
		}

		console.error("\nRun `bun run icons:generate` to auto-fix, normalize, and center icons.\n");

		return false;
	}

	console.log(`✅ All ${fileCount} icon(s) passed strict SVG & centering lint!`);

	return true;
}

if (import.meta.main) {
	lintSvgs()
		.then((passed) => {
			if (!passed) process.exit(1);
		})
		.catch((err) => {
			console.error("Linter failed:", err);
			process.exit(1);
		});
}
