import { ZoomInIcon, ZoomOutIcon } from "@ghurki-cricket/icons-react";
import { useCallback, useState, useTransition } from "react";
import Cropper, { type Area, type Point } from "react-easy-crop";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { cropAndOptimizePlayerImage, type OptimizedPlayerImages } from "@/lib/crop";

type CropState = {
	crop: Point;
	zoom: number;
	croppedAreaPixels: Area | null;
	error: string | null;
};

const INITIAL_CROP_STATE: CropState = {
	crop: { x: 0, y: 0 },
	zoom: 1,
	croppedAreaPixels: null,
	error: null,
};

type ImageCropDialogProps = {
	open: boolean;
	imageSrc: string | null;
	onOpenChange: (open: boolean) => void;
	onCrop: (result: OptimizedPlayerImages) => void;
};

export function ImageCropDialog({ open, imageSrc, onOpenChange, onCrop }: ImageCropDialogProps) {
	const [isCropping, startCropTransition] = useTransition();

	const [cropState, setCropState] = useState<CropState>(INITIAL_CROP_STATE);

	const handleOpenChange = (nextOpen: boolean) => {
		if (isCropping) {
			return;
		}

		if (!nextOpen) {
			setCropState(INITIAL_CROP_STATE);
		}

		onOpenChange(nextOpen);
	};

	const handleCropChange = useCallback((crop: Point) => {
		setCropState((prev) => ({ ...prev, crop }));
	}, []);

	const handleZoomChange = useCallback((zoom: number) => {
		setCropState((prev) => ({ ...prev, zoom }));
	}, []);

	const handleCropComplete = useCallback((_croppedArea: Area, croppedAreaPixels: Area) => {
		setCropState((prev) => ({ ...prev, croppedAreaPixels }));
	}, []);

	const handleConfirm = () => {
		if (!imageSrc || !cropState.croppedAreaPixels || isCropping) {
			return;
		}

		const targetArea = cropState.croppedAreaPixels;

		startCropTransition(async () => {
			setCropState((prev) => ({ ...prev, error: null }));

			try {
				const optimized = await cropAndOptimizePlayerImage(imageSrc, targetArea);
				onCrop(optimized);
				setCropState(INITIAL_CROP_STATE);
				onOpenChange(false);
			} catch (err) {
				const message = err instanceof Error ? err.message : "Failed to crop image.";
				setCropState((prev) => ({ ...prev, error: message }));
			}
		});
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Edit Image</DialogTitle>
				</DialogHeader>

				{imageSrc && (
					<div className="space-y-4">
						<div className="relative h-72 w-full overflow-hidden rounded-lg bg-muted sm:h-80">
							<Cropper
								image={imageSrc}
								crop={cropState.crop}
								zoom={cropState.zoom}
								aspect={1}
								showGrid
								onCropChange={handleCropChange}
								onZoomChange={handleZoomChange}
								onCropComplete={handleCropComplete}
							/>
						</div>

						<div className="flex items-center gap-3 text-muted-foreground">
							<ZoomOutIcon className="size-4 shrink-0" />
							<input
								type="range"
								min={1}
								max={3}
								step={0.05}
								value={cropState.zoom}
								onChange={(event) => handleZoomChange(Number(event.target.value))}
								className="h-1.5 w-full cursor-pointer accent-primary"
							/>
							<ZoomInIcon className="size-4 shrink-0" />
						</div>

						{cropState.error && (
							<p className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
								{cropState.error}
							</p>
						)}
					</div>
				)}

				<DialogFooter>
					<Button type="button" variant="outline" disabled={isCropping} onClick={() => handleOpenChange(false)}>
						Cancel
					</Button>
					<Button type="button" disabled={isCropping || !cropState.croppedAreaPixels} onClick={handleConfirm}>
						{isCropping && <Spinner />}
						{isCropping ? "Cropping..." : "Crop"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
