import * as cheerio from "cheerio";
import fs from "node:fs/promises";
import path from "node:path";
import { optimize } from "svgo";

import { centerAndNormalizeSvg, centerSvgIfDrifted } from "./geometry";

export type IconVariant = "outline" | "fill";

const PACKAGE_DIR = path.resolve(import.meta.dirname, "..");
const ICONS_ROOT_DIR = path.join(PACKAGE_DIR, "svg");
const FILL_TARGET_LIVE_SIZE = 22;
const OUTLINE_MAX_CENTER_DRIFT = 0.75;

const VARIANTS: IconVariant[] = ["outline", "fill"];

function formatSvgOutput(xml: string): string {
	const result = optimize(xml, {
		multipass: false,
		js2svg: {
			pretty: true,
			indent: 2,
		},
		plugins: ["sortAttrs"],
	});

	return `${result.data.trim()}\n`;
}

export async function formatSvgFile(filePath: string, variant: IconVariant) {
	const raw = await fs.readFile(filePath, "utf-8");
	const originalSize = Buffer.byteLength(raw, "utf-8");

	const preOptimized = optimize(raw, {
		multipass: true,
		plugins: [
			"removeDimensions",
			"removeXMLProcInst",
			"removeComments",
			"removeMetadata",
			"removeEditorsNSData",
			"cleanupIds",
			"convertTransform",
			...(variant === "fill" ? (["removeUselessStrokeAndFill"] as const) : []),
			"sortAttrs",
			{
				name: "removeAttrs",
				params: {
					attrs: ["class", "id", "style", "color", "data-.*"],
				},
			},
		],
	});

	const $ = cheerio.load(preOptimized.data, { xmlMode: true });
	const svg = $("svg");

	svg.removeAttr("class");
	svg.removeAttr("id");
	svg.removeAttr("style");
	svg.removeAttr("color");
	svg.removeAttr("width");
	svg.removeAttr("height");
	svg.removeAttr("xml:space");

	if (variant === "outline") {
		svg.attr("xmlns", "http://www.w3.org/2000/svg");
		svg.attr("viewBox", "0 0 24 24");
		svg.attr("fill", "none");
		svg.attr("stroke", "currentColor");
		svg.attr("stroke-width", "1.5");
		svg.attr("stroke-linecap", "round");
		svg.attr("stroke-linejoin", "round");

		svg.find("*").each((_, elem) => {
			if (elem.type !== "tag") return;
			const $el = $(elem);
			$el.removeAttr("class");
			$el.removeAttr("id");
			$el.removeAttr("style");

			const childFill = $el.attr("fill");

			if (childFill === "currentColor") {
				// Mixed icon (e.g. expanded-stroke fill path inside an outline icon)
				$el.attr("stroke", "none");
				$el.removeAttr("stroke-width");
				$el.removeAttr("stroke-linecap");
				$el.removeAttr("stroke-linejoin");
			} else {
				if (childFill === "none") $el.removeAttr("fill");

				if ($el.attr("stroke") === "currentColor") $el.removeAttr("stroke");

				if ($el.attr("stroke-width") === "1.5") $el.removeAttr("stroke-width");

				if ($el.attr("stroke-linecap") === "round") $el.removeAttr("stroke-linecap");

				if ($el.attr("stroke-linejoin") === "round") $el.removeAttr("stroke-linejoin");
			}
		});

		centerSvgIfDrifted($, OUTLINE_MAX_CENTER_DRIFT);
	} else {
		svg.attr("xmlns", "http://www.w3.org/2000/svg");
		svg.attr("viewBox", "0 0 24 24");
		svg.attr("fill", "currentColor");
		svg.removeAttr("stroke");
		svg.removeAttr("stroke-width");
		svg.removeAttr("stroke-linecap");
		svg.removeAttr("stroke-linejoin");

		svg.find("*").each((_, elem) => {
			if (elem.type !== "tag") return;
			const $el = $(elem);
			$el.removeAttr("class");
			$el.removeAttr("id");
			$el.removeAttr("style");
			$el.removeAttr("stroke");

			if ($el.attr("fill") === "currentColor") {
				$el.removeAttr("fill");
			}
		});

		centerAndNormalizeSvg($, FILL_TARGET_LIVE_SIZE);
	}

	const formattedSvg = formatSvgOutput($.xml());
	const newSize = Buffer.byteLength(formattedSvg, "utf-8");

	if (formattedSvg !== raw) {
		await fs.writeFile(filePath, formattedSvg, "utf-8");
	}

	return {
		file: `${variant}/${path.basename(filePath)}`,
		originalSize,
		newSize,
		saved: originalSize - newSize,
	};
}

export async function formatSvgs(): Promise<void> {
	console.log("✨ Formatting, normalizing, and centering SVGs in icons/...");

	let totalFiles = 0;
	let totalOriginal = 0;
	let totalNew = 0;

	for (const variant of VARIANTS) {
		const variantDir = path.join(ICONS_ROOT_DIR, variant);
		const files = (await fs.readdir(variantDir)).filter((f) => f.endsWith(".svg")).sort();

		for (const file of files) {
			const res = await formatSvgFile(path.join(variantDir, file), variant);
			totalFiles += 1;
			totalOriginal += res.originalSize;
			totalNew += res.newSize;
			const delta = res.saved >= 0 ? `-${res.saved}B` : `+${Math.abs(res.saved)}B`;
			console.log(`  • ${res.file}: ${res.originalSize}B → ${res.newSize}B (${delta})`);
		}
	}

	const totalDelta = totalOriginal - totalNew;
	console.log(`🎉 Formatted ${totalFiles} icon(s). Total size: ${totalNew}B (Saved: ${totalDelta}B)`);
}

if (import.meta.main) {
	formatSvgs().catch((err) => {
		console.error("Formatting failed:", err);
		process.exit(1);
	});
}
