import { LogoutIcon, UserIcon } from "@ghurki-cricket/icons-react";
import { createFileRoute } from "@tanstack/react-router";
import { useTransition } from "react";

import { PageLayout } from "@/components/page-layout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { signOut } from "@/lib/supabase/auth";

export const Route = createFileRoute("/_auth/account")({
	component: () => {
		const { user } = Route.useRouteContext();
		const [isSigningOut, startTransition] = useTransition();

		function handleSignOut() {
			startTransition(async () => {
				await signOut();
			});
		}

		return (
			<PageLayout title="Account">
				<Card className="max-w-md">
					<CardHeader>
						<div className="flex items-center gap-3">
							<Avatar size="lg">
								{user.avatar && <AvatarImage src={user.avatar} alt={user.name ?? "User"} />}
								<AvatarFallback className="size-1/2" render={<UserIcon />} />
							</Avatar>
							<div className="min-w-0">
								<CardTitle>
									<span className="block truncate">{user.name}</span>
								</CardTitle>
								{user.email && (
									<CardDescription>
										<span className="block truncate">{user.email}</span>
									</CardDescription>
								)}
							</div>
						</div>
					</CardHeader>
					<CardContent>
						<dl className="flex flex-col gap-2 text-xs">
							<div className="flex items-center justify-between gap-4">
								<dt className="text-muted-foreground">Name</dt>
								<dd className="truncate font-medium">{user.name ?? "—"}</dd>
							</div>
							<div className="flex items-center justify-between gap-4">
								<dt className="text-muted-foreground">Email</dt>
								<dd className="truncate font-medium">{user.email ?? "—"}</dd>
							</div>
						</dl>
					</CardContent>
					<CardFooter>
						<Button type="button" variant="destructive" size="sm" disabled={isSigningOut} onClick={handleSignOut}>
							<LogoutIcon />
							{isSigningOut ? "Signing out..." : "Sign out"}
						</Button>
					</CardFooter>
				</Card>
			</PageLayout>
		);
	},
});
