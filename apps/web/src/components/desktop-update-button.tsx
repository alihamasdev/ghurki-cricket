import { AlertIcon, DownloadIcon, GhurkiCricketIcon } from "@ghurki-cricket/icons-react";

import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { Spinner } from "@/components/ui/spinner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
	applyDesktopUpdate,
	checkForDesktopUpdates,
	downloadDesktopUpdate,
	isDesktopApp,
	useDesktopUpdateState,
	type DesktopUpdateState,
} from "@/lib/desktop";

type UpdateButtonIcon = "download" | "spinner" | "up-to-date" | "error";

type UpdateButtonConfig = {
	label: string;
	tooltip: string;
	variant: "default" | "secondary";
	disabled: boolean;
	icon: UpdateButtonIcon;
	onClick?: () => void;
};

const getUpdateButtonConfig = (updateState: DesktopUpdateState): UpdateButtonConfig | null => {
	switch (updateState.status) {
		case "idle":
			return null;
		case "checking":
			return {
				label: "Checking for updates...",
				tooltip: "Checking for updates...",
				variant: "secondary",
				disabled: true,
				icon: "spinner",
			};
		case "up-to-date": {
			const suffix = updateState.currentVersion ? ` (v${updateState.currentVersion})` : "";

			return {
				label: `Up to date${suffix}`,
				tooltip: `Ghurki Cricket is up to date${suffix}`,
				variant: "secondary",
				disabled: true,
				icon: "up-to-date",
			};
		}

		case "available": {
			const versionLabel = updateState.availableVersion ? ` v${updateState.availableVersion}` : "";

			return {
				label: `Download update${versionLabel}`,
				tooltip: `Download Ghurki Cricket${versionLabel}`,
				variant: "default",
				disabled: false,
				icon: "download",
				onClick: () => {
					downloadDesktopUpdate();
				},
			};
		}

		case "downloading": {
			const label = updateState.progress !== null ? `Downloading (${updateState.progress}%)` : "Downloading update...";

			return {
				label,
				tooltip: label,
				variant: "secondary",
				disabled: true,
				icon: "spinner",
			};
		}

		case "ready": {
			const versionLabel = updateState.availableVersion ? ` (v${updateState.availableVersion})` : "";

			return {
				label: "Restart to update",
				tooltip: `Restart to apply update${versionLabel}`,
				variant: "default",
				disabled: false,
				icon: "download",
				onClick: () => {
					applyDesktopUpdate();
				},
			};
		}

		case "applying":
			return {
				label: "Restarting...",
				tooltip: "Applying update and restarting...",
				variant: "secondary",
				disabled: true,
				icon: "spinner",
			};
		case "error":
			return {
				label: "Update failed · Retry",
				tooltip: updateState.error ?? "Retry update",
				variant: "secondary",
				disabled: false,
				icon: "error",
				onClick: () => {
					if (updateState.availableVersion) {
						downloadDesktopUpdate();
					} else {
						checkForDesktopUpdates();
					}
				},
			};
	}
};

const renderUpdateIcon = (icon: UpdateButtonIcon) => {
	switch (icon) {
		case "download":
			return <DownloadIcon />;
		case "spinner":
			return <Spinner />;
		case "up-to-date":
			return <GhurkiCricketIcon />;
		case "error":
			return <AlertIcon />;
	}
};

export function DesktopUpdateButton() {
	const isDesktop = __IS_DESKTOP__ === true && isDesktopApp();
	const updateState = useDesktopUpdateState();
	const { state, isMobile } = useSidebar();

	if (!isDesktop) {
		return null;
	}

	const config = getUpdateButtonConfig(updateState);

	if (!config) {
		return null;
	}

	const isCollapsed = state === "collapsed" && !isMobile;

	if (isCollapsed) {
		return (
			<Tooltip>
				<TooltipTrigger render={<Button variant={config.variant} size="icon" disabled={config.disabled} onClick={config.onClick} />}>
					{renderUpdateIcon(config.icon)}
				</TooltipTrigger>
				<TooltipContent side="right" align="center">
					{config.tooltip}
				</TooltipContent>
			</Tooltip>
		);
	}

	return (
		<Button variant={config.variant} className="w-full" disabled={config.disabled} onClick={config.onClick}>
			{renderUpdateIcon(config.icon)}
			<span className="truncate">{config.label}</span>
		</Button>
	);
}
