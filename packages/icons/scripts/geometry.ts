import type { CheerioAPI } from "cheerio";
import { svgPathBbox } from "svg-path-bbox";
import svgpath from "svgpath";

export type BoundingBox = {
	minX: number;
	minY: number;
	maxX: number;
	maxY: number;
	width: number;
	height: number;
	centerX: number;
	centerY: number;
};

const ROUND_PRECISION = 3;

function roundNum(value: number): number {
	const factor = 10 ** ROUND_PRECISION;

	return Math.round(value * factor) / factor;
}

function parsePoints(points: string): Array<[number, number]> {
	const nums = points
		.trim()
		.split(/[\s,]+/)
		.map(Number)
		.filter((n) => !Number.isNaN(n));

	const pairs: Array<[number, number]> = [];

	for (let i = 0; i + 1 < nums.length; i += 2) {
		const x = nums[i];
		const y = nums[i + 1];

		if (x !== undefined && y !== undefined) {
			pairs.push([x, y]);
		}
	}

	return pairs;
}

export function getSvgBoundingBox($: CheerioAPI): BoundingBox | null {
	let minX = Number.POSITIVE_INFINITY;
	let minY = Number.POSITIVE_INFINITY;
	let maxX = Number.NEGATIVE_INFINITY;
	let maxY = Number.NEGATIVE_INFINITY;

	const expand = (x1: number, y1: number, x2: number, y2: number) => {
		if (x1 < minX) minX = x1;

		if (y1 < minY) minY = y1;

		if (x2 > maxX) maxX = x2;

		if (y2 > maxY) maxY = y2;
	};

	$("svg")
		.find("*")
		.each((_, elem) => {
			if (elem.type !== "tag") return;
			const tag = elem.tagName.toLowerCase();
			const $el = $(elem);

			switch (tag) {
				case "path": {
					const d = $el.attr("d");

					if (!d) return;
					const [x1, y1, x2, y2] = svgPathBbox(d);
					expand(x1, y1, x2, y2);
					break;
				}

				case "circle": {
					const cx = Number($el.attr("cx") ?? 0);
					const cy = Number($el.attr("cy") ?? 0);
					const r = Number($el.attr("r") ?? 0);
					expand(cx - r, cy - r, cx + r, cy + r);
					break;
				}

				case "ellipse": {
					const cx = Number($el.attr("cx") ?? 0);
					const cy = Number($el.attr("cy") ?? 0);
					const rx = Number($el.attr("rx") ?? 0);
					const ry = Number($el.attr("ry") ?? 0);
					expand(cx - rx, cy - ry, cx + rx, cy + ry);
					break;
				}

				case "rect": {
					const x = Number($el.attr("x") ?? 0);
					const y = Number($el.attr("y") ?? 0);
					const width = Number($el.attr("width") ?? 0);
					const height = Number($el.attr("height") ?? 0);
					expand(x, y, x + width, y + height);
					break;
				}

				case "line": {
					const x1 = Number($el.attr("x1") ?? 0);
					const y1 = Number($el.attr("y1") ?? 0);
					const x2 = Number($el.attr("x2") ?? 0);
					const y2 = Number($el.attr("y2") ?? 0);
					expand(Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2));
					break;
				}

				case "polyline":
				case "polygon": {
					const points = parsePoints($el.attr("points") ?? "");

					for (const [px, py] of points) {
						expand(px, py, px, py);
					}

					break;
				}
			}
		});

	if (!Number.isFinite(minX) || !Number.isFinite(minY)) {
		return null;
	}

	const width = maxX - minX;
	const height = maxY - minY;

	return {
		minX,
		minY,
		maxX,
		maxY,
		width,
		height,
		centerX: minX + width / 2,
		centerY: minY + height / 2,
	};
}

export function transformSvgGeometry($: CheerioAPI, scale: number, dx: number, dy: number): void {
	$("svg")
		.find("*")
		.each((_, elem) => {
			if (elem.type !== "tag") return;
			const tag = elem.tagName.toLowerCase();
			const $el = $(elem);

			switch (tag) {
				case "path": {
					const d = $el.attr("d");

					if (!d) return;
					const transformed = svgpath(d).scale(scale).translate(dx, dy).round(ROUND_PRECISION).toString();
					$el.attr("d", transformed);
					break;
				}

				case "circle": {
					const cx = Number($el.attr("cx") ?? 0);
					const cy = Number($el.attr("cy") ?? 0);
					const r = Number($el.attr("r") ?? 0);
					$el.attr("cx", String(roundNum(cx * scale + dx)));
					$el.attr("cy", String(roundNum(cy * scale + dy)));
					$el.attr("r", String(roundNum(r * scale)));
					break;
				}

				case "ellipse": {
					const cx = Number($el.attr("cx") ?? 0);
					const cy = Number($el.attr("cy") ?? 0);
					const rx = Number($el.attr("rx") ?? 0);
					const ry = Number($el.attr("ry") ?? 0);
					$el.attr("cx", String(roundNum(cx * scale + dx)));
					$el.attr("cy", String(roundNum(cy * scale + dy)));
					$el.attr("rx", String(roundNum(rx * scale)));
					$el.attr("ry", String(roundNum(ry * scale)));
					break;
				}

				case "rect": {
					const x = Number($el.attr("x") ?? 0);
					const y = Number($el.attr("y") ?? 0);
					const width = Number($el.attr("width") ?? 0);
					const height = Number($el.attr("height") ?? 0);
					$el.attr("x", String(roundNum(x * scale + dx)));
					$el.attr("y", String(roundNum(y * scale + dy)));
					$el.attr("width", String(roundNum(width * scale)));
					$el.attr("height", String(roundNum(height * scale)));
					const rx = $el.attr("rx");
					const ry = $el.attr("ry");

					if (rx !== undefined) $el.attr("rx", String(roundNum(Number(rx) * scale)));

					if (ry !== undefined) $el.attr("ry", String(roundNum(Number(ry) * scale)));
					break;
				}

				case "line": {
					const x1 = Number($el.attr("x1") ?? 0);
					const y1 = Number($el.attr("y1") ?? 0);
					const x2 = Number($el.attr("x2") ?? 0);
					const y2 = Number($el.attr("y2") ?? 0);
					$el.attr("x1", String(roundNum(x1 * scale + dx)));
					$el.attr("y1", String(roundNum(y1 * scale + dy)));
					$el.attr("x2", String(roundNum(x2 * scale + dx)));
					$el.attr("y2", String(roundNum(y2 * scale + dy)));
					break;
				}

				case "polyline":
				case "polygon": {
					const points = parsePoints($el.attr("points") ?? "");

					const transformed = points.map(([px, py]) => `${roundNum(px * scale + dx)},${roundNum(py * scale + dy)}`).join(" ");

					$el.attr("points", transformed);
					break;
				}
			}
		});
}

export function centerAndNormalizeSvg($: CheerioAPI, targetLiveSize: number): BoundingBox | null {
	const bbox = getSvgBoundingBox($);

	if (!bbox) return null;

	const maxDim = Math.max(bbox.width, bbox.height);

	if (maxDim === 0) return bbox;

	if (Math.abs(maxDim - targetLiveSize) < 0.05 && Math.abs(bbox.centerX - 12) < 0.05 && Math.abs(bbox.centerY - 12) < 0.05) {
		return bbox;
	}

	const scale = targetLiveSize / maxDim;
	const dx = 12 - bbox.centerX * scale;
	const dy = 12 - bbox.centerY * scale;

	transformSvgGeometry($, scale, dx, dy);

	return getSvgBoundingBox($);
}

export function centerSvgIfDrifted($: CheerioAPI, maxDrift: number): BoundingBox | null {
	const bbox = getSvgBoundingBox($);

	if (!bbox) return null;

	const dx = 12 - bbox.centerX;
	const dy = 12 - bbox.centerY;

	if (Math.abs(dx) > maxDrift || Math.abs(dy) > maxDrift) {
		transformSvgGeometry($, 1, dx, dy);

		return getSvgBoundingBox($);
	}

	return bbox;
}
