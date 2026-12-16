import { cn } from "cn";

export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
	return <div data-slot="skeleton" className={cn("w-full animate-pulse rounded-xl bg-muted", className)} {...props} />;
}
