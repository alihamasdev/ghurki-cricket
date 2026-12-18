import { AlertIcon } from "@ghurki-cricket/icons-react";

import { Empty, EmptyContent, EmptyDescription, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

type PageLayoutProps = React.PropsWithChildren<{
	title: string;
	className?: string;
	headerRight?: React.ReactNode;
}>;

export function PageLayout({ title, headerRight, children }: PageLayoutProps) {
	return (
		<>
			<header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
				<div className="flex shrink-0 items-center gap-3">
					<h1 className="text-lg font-semibold sm:text-xl sm:leading-9">{title}</h1>
				</div>
				{headerRight}
			</header>
			{children}
		</>
	);
}

export function PageError({ error, ...props }: { error?: string } & React.ComponentProps<typeof Empty>) {
	return (
		<Empty {...props}>
			<EmptyContent>
				<EmptyMedia variant="icon">
					<AlertIcon />
				</EmptyMedia>
				<EmptyTitle>Something went wrong, please try again</EmptyTitle>
				{error && <EmptyDescription>{error}</EmptyDescription>}
			</EmptyContent>
		</Empty>
	);
}
