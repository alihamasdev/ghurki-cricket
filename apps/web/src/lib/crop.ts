import type { Area } from "react-easy-crop";

export const PROFILE_SIZE = 500;
export const PROFILE_QUALITY = 80;
export const AVATAR_SIZE = 64;
export const AVATAR_QUALITY = 75;

export type OptimizedPlayerImages = {
	profileBlob: Blob;
	avatarBlob: Blob;
	previewUrl: string;
};

function loadImage(src: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const image = new Image();
		image.addEventListener("load", () => resolve(image));
		image.addEventListener("error", () => reject(new Error("Failed to decode selected image.")));
		image.src = src;
	});
}

function createSquareCanvas(size: number) {
	const canvas = document.createElement("canvas");
	canvas.width = size;
	canvas.height = size;

	const ctx = canvas.getContext("2d");

	if (!ctx) {
		throw new Error("Could not initialize 2D canvas context.");
	}

	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = "high";

	return { canvas, ctx };
}

function downscaleCanvas(source: HTMLCanvasElement, targetSize: number): HTMLCanvasElement {
	let current = source;

	while (current.width / 2 > targetSize) {
		const nextSize = Math.max(targetSize, Math.round(current.width / 2));
		const { canvas, ctx } = createSquareCanvas(nextSize);
		ctx.drawImage(current, 0, 0, nextSize, nextSize);
		current = canvas;
	}

	if (current.width !== targetSize) {
		const { canvas, ctx } = createSquareCanvas(targetSize);
		ctx.drawImage(current, 0, 0, targetSize, targetSize);
		current = canvas;
	}

	return current;
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
	return new Promise((resolve) => {
		canvas.toBlob((blob) => resolve(blob), type, quality);
	});
}

async function encodeCanvasToWebpBlob(canvas: HTMLCanvasElement, qualityPercent: number): Promise<Blob> {
	const nativeBlob = await canvasToBlob(canvas, "image/webp", qualityPercent / 100);

	if (nativeBlob && nativeBlob.type === "image/webp") {
		return nativeBlob;
	}

	const ctx = canvas.getContext("2d");

	if (!ctx) {
		throw new Error("Could not read canvas image data for WebP encoding.");
	}

	const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
	const { encode } = await import("@jsquash/webp");
	const encoded = await encode(imageData, { quality: qualityPercent });

	return new Blob([new Uint8Array(encoded)], { type: "image/webp" });
}

export async function cropAndOptimizePlayerImage(imageSrc: string, cropArea: Area): Promise<OptimizedPlayerImages> {
	const image = await loadImage(imageSrc);

	const { canvas: profileCanvas, ctx: profileCtx } = createSquareCanvas(PROFILE_SIZE);
	profileCtx.drawImage(image, cropArea.x, cropArea.y, cropArea.width, cropArea.height, 0, 0, PROFILE_SIZE, PROFILE_SIZE);

	const avatarCanvas = downscaleCanvas(profileCanvas, AVATAR_SIZE);

	const [profileBlob, avatarBlob] = await Promise.all([
		encodeCanvasToWebpBlob(profileCanvas, PROFILE_QUALITY),
		encodeCanvasToWebpBlob(avatarCanvas, AVATAR_QUALITY),
	]);

	return {
		profileBlob,
		avatarBlob,
		previewUrl: URL.createObjectURL(profileBlob),
	};
}
