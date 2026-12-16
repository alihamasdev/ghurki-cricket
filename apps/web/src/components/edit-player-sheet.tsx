import { groupFilters, type GroupFilter as PlayerGroup } from "@ghurki-cricket/api/filters";
import { CameraPlusIcon, UserIcon } from "@ghurki-cricket/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, useTransition } from "react";

import { getPlayerImageUrl } from "@/components/avatar";
import { ImageCropDialog } from "@/components/image-crop-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import type { OptimizedPlayerImages } from "@/lib/crop";
import { deletePlayerImages, normalizePlayerStorageKey, renamePlayerImages, uploadPlayerImages } from "@/lib/supabase/storage";
import { trpc } from "@/utils/trpc";

export type EditablePlayer = {
	name: string;
	role: string;
	group: PlayerGroup;
	avatar: string | null;
};

type FormState = {
	name: string;
	role: string;
	group: PlayerGroup;
	error: string | null;
};

type CropModalState = {
	open: boolean;
	imageSrc: string | null;
};

const formatGroupLabel = (group: PlayerGroup): string => {
	switch (group) {
		case "core":
			return "Core";
		case "family":
			return "Family";
		case "friends":
			return "Friends";
	}
};

type EditPlayerSheetProps = {
	player: EditablePlayer | null;
	onClose: () => void;
};

export function EditPlayerSheet({ player, onClose }: EditPlayerSheetProps) {
	const queryClient = useQueryClient();
	const updateMutation = useMutation(trpc.admin.players.update.mutationOptions());

	const fileInputRef = useRef<HTMLInputElement>(null);

	const [isSaving, startSaveTransition] = useTransition();

	const [pendingImage, setPendingImage] = useState<OptimizedPlayerImages | null>(null);
	const [cropModal, setCropModal] = useState<CropModalState>({ open: false, imageSrc: null });

	const [formState, setFormState] = useState<FormState>({
		name: player?.name ?? "",
		role: player?.role ?? "",
		group: player?.group ?? "core",
		error: null,
	});

	const cleanupAndClose = () => {
		if (isSaving) {
			return;
		}

		if (pendingImage) {
			URL.revokeObjectURL(pendingImage.previewUrl);
			setPendingImage(null);
		}

		if (cropModal.imageSrc) {
			URL.revokeObjectURL(cropModal.imageSrc);
			setCropModal({ open: false, imageSrc: null });
		}

		onClose();
	};

	const handleFileSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = "";

		if (!file) {
			return;
		}

		if (!file.type.startsWith("image/")) {
			setFormState((prev) => ({ ...prev, error: "Please select a valid image file." }));

			return;
		}

		if (cropModal.imageSrc) {
			URL.revokeObjectURL(cropModal.imageSrc);
		}

		setFormState((prev) => ({ ...prev, error: null }));
		setCropModal({ open: true, imageSrc: URL.createObjectURL(file) });
	};

	const handleCropDialogOpenChange = (open: boolean) => {
		if (!open && cropModal.imageSrc) {
			URL.revokeObjectURL(cropModal.imageSrc);
			setCropModal({ open: false, imageSrc: null });

			return;
		}

		setCropModal((prev) => ({ ...prev, open }));
	};

	const handleCropComplete = (result: OptimizedPlayerImages) => {
		setPendingImage((prev) => {
			if (prev) {
				URL.revokeObjectURL(prev.previewUrl);
			}

			return result;
		});
	};

	const handleSave = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		if (!player || isSaving) {
			return;
		}

		const trimmedName = formState.name.trim();
		const trimmedRole = formState.role.trim();

		if (!trimmedName || !trimmedRole) {
			setFormState((prev) => ({ ...prev, error: "Name and role are required." }));

			return;
		}

		const currentName = player.name;
		const nextGroup = formState.group;
		const imageToUpload = pendingImage;
		const isRenaming = trimmedName !== currentName;
		const storageKeyChanged = normalizePlayerStorageKey(currentName) !== normalizePlayerStorageKey(trimmedName);

		startSaveTransition(async () => {
			setFormState((prev) => ({ ...prev, error: null }));

			try {
				await updateMutation.mutateAsync({
					currentName,
					name: trimmedName,
					role: trimmedRole,
					group: nextGroup,
					avatar: imageToUpload ? String(Date.now()) : undefined,
				});

				if (imageToUpload) {
					await uploadPlayerImages(trimmedName, imageToUpload.profileBlob, imageToUpload.avatarBlob);

					if (isRenaming && storageKeyChanged) {
						await deletePlayerImages(currentName);
					}
				} else if (isRenaming && storageKeyChanged) {
					await renamePlayerImages(currentName, trimmedName);
				}

				if (isRenaming) {
					await queryClient.invalidateQueries();
				} else {
					await queryClient.invalidateQueries({ queryKey: trpc.players.list.queryKey() });
				}

				if (imageToUpload) {
					URL.revokeObjectURL(imageToUpload.previewUrl);
					setPendingImage(null);
				}

				onClose();
			} catch (err) {
				const message = err instanceof Error ? err.message : "Failed to save changes.";
				setFormState((prev) => ({ ...prev, error: message }));
			}
		});
	};

	const hasChanges =
		player !== null &&
		(formState.name.trim() !== player.name ||
			formState.role.trim() !== player.role ||
			formState.group !== player.group ||
			pendingImage !== null);

	const avatarSrc = pendingImage?.previewUrl ?? (player ? getPlayerImageUrl(player.name, "profile", undefined, player.avatar) : "");

	if (!player) {
		return null;
	}

	return (
		<>
			<input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileSelected} className="hidden" />

			<Sheet open={player !== null} onOpenChange={(open) => !open && cleanupAndClose()}>
				<SheetContent side="right">
					<SheetHeader>
						<SheetTitle>Edit Player</SheetTitle>
					</SheetHeader>

					<form className="flex flex-col gap-5 p-4" onSubmit={handleSave}>
						<div className="flex justify-center">
							<div className="relative">
								<Avatar key={avatarSrc} className="size-24">
									<AvatarImage src={avatarSrc} alt={player.name} />
									<AvatarFallback className="size-1/2" render={<UserIcon />} />
								</Avatar>
								<div className="absolute -right-1 -bottom-1">
									<Button type="button" size="icon-sm" disabled={isSaving} onClick={() => fileInputRef.current?.click()}>
										<CameraPlusIcon />
									</Button>
								</div>
							</div>
						</div>

						{formState.error && (
							<p className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
								{formState.error}
							</p>
						)}

						<div className="space-y-2">
							<Label htmlFor="player-name-input">Name</Label>
							<Input
								id="player-name-input"
								value={formState.name}
								onChange={(event) => setFormState((prev) => ({ ...prev, name: event.target.value }))}
								required
							/>
						</div>

						<div className="space-y-2">
							<Label htmlFor="player-role-input">Role</Label>
							<Input
								id="player-role-input"
								value={formState.role}
								onChange={(event) => setFormState((prev) => ({ ...prev, role: event.target.value }))}
								required
							/>
						</div>

						<div className="space-y-2">
							<Label>Group</Label>
							<div className="grid grid-cols-3 gap-2">
								{groupFilters.map((groupValue) => (
									<Button
										key={groupValue}
										type="button"
										variant={formState.group === groupValue ? "default" : "outline"}
										onClick={() => setFormState((prev) => ({ ...prev, group: groupValue }))}
									>
										{formatGroupLabel(groupValue)}
									</Button>
								))}
							</div>
						</div>

						<div className="grid grid-cols-2 gap-2">
							<Button type="button" variant="outline" disabled={isSaving} onClick={cleanupAndClose}>
								Cancel
							</Button>
							<Button type="submit" disabled={isSaving || !hasChanges}>
								{isSaving && <Spinner />}
								{isSaving ? "Saving..." : "Save"}
							</Button>
						</div>
					</form>
				</SheetContent>
			</Sheet>

			<ImageCropDialog
				open={cropModal.open}
				imageSrc={cropModal.imageSrc}
				onOpenChange={handleCropDialogOpenChange}
				onCrop={handleCropComplete}
			/>
		</>
	);
}
