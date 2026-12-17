import { createFileRoute } from "@tanstack/react-router";

import { PageLayout } from "@/components/layout/page-layout";
import { Separator } from "@/components/ui/separator";
import { seo } from "@/lib/seo";

const LAST_UPDATED = "December 12, 2026";

export const Route = createFileRoute("/_legal/privacy-policy")({
	head: () => seo("Privacy Policy", "How Ghurki Cricket collects, uses, and protects your information."),
	component: () => {
		return (
			<PageLayout title="Privacy Policy">
				<article className="space-y-6">
					<header className="space-y-2">
						<p className="text-xs text-muted-foreground">Last updated: {LAST_UPDATED}</p>
						<p className="text-sm leading-relaxed text-muted-foreground">
							This Privacy Policy explains what information Ghurki Cricket (stats.alihamas.pk) collects, how it is used, and the choices you
							have regarding your data.
						</p>
					</header>
					<Separator />
					<div className="space-y-6">
						<section className="space-y-2.5">
							<h2 className="text-base font-semibold tracking-tight text-foreground">1. Information We Collect</h2>
							<div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
								<p>
									You can browse all public cricket statistics, match histories, team records, and player comparisons on Ghurki Cricket
									without creating an account.
								</p>
								<p>We only collect limited information in the following situations:</p>
								<ul className="list-disc space-y-1.5 pl-5">
									<li>
										<strong className="font-medium text-foreground">Account information (optional sign-in):</strong> If you choose to sign
										in using GitHub OAuth through Supabase Authentication, we receive basic profile details provided by GitHub, including
										your name, email address, and profile avatar URL.
									</li>
									<li>
										<strong className="font-medium text-foreground">Community cricket records:</strong> Player names, roles, group
										classifications, profile photos, match statistics, attendance records, and shared match expenses are entered by club
										administrators and displayed publicly on the site.
									</li>
									<li>
										<strong className="font-medium text-foreground">Usage analytics:</strong> In production, we use Google Analytics to
										collect aggregated, non-personally-identifying usage metrics such as pages visited, approximate region, and browser or
										device type.
									</li>
								</ul>
							</div>
						</section>

						<section className="space-y-2.5">
							<h2 className="text-base font-semibold tracking-tight text-foreground">2. How We Use Information</h2>
							<div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
								<p>We use the information described above strictly to operate and improve Ghurki Cricket:</p>
								<ul className="list-disc space-y-1.5 pl-5">
									<li>Authenticate your session and display your account profile when you sign in.</li>
									<li>Verify administrative permissions for authorized club maintainers.</li>
									<li>Publish match results, leaderboards, player comparisons, and shared expense summaries.</li>
									<li>Understand overall site traffic and improve performance and usability.</li>
								</ul>
							</div>
						</section>

						<section className="space-y-2.5">
							<h2 className="text-base font-semibold tracking-tight text-foreground">3. Cookies and Browser Storage</h2>
							<div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
								<p>Ghurki Cricket uses minimal browser storage and cookies for essential functionality and analytics:</p>
								<ul className="list-disc space-y-1.5 pl-5">
									<li>
										<strong className="font-medium text-foreground">Authentication session storage:</strong> Supabase stores session tokens
										in your browser so you stay signed in across page reloads and tokens refresh automatically.
									</li>
									<li>
										<strong className="font-medium text-foreground">Interface preferences:</strong> A functional cookie (
										<code className="text-foreground">sidebar_state</code>) remembers whether the navigation sidebar is expanded or
										collapsed.
									</li>
									<li>
										<strong className="font-medium text-foreground">Analytics cookies:</strong> Google Analytics may set cookies to
										distinguish visitors and measure traffic. You can block or opt out of Google Analytics via your browser settings or the
										Google Analytics Opt-out Browser Add-on.
									</li>
								</ul>
							</div>
						</section>

						<section className="space-y-2.5">
							<h2 className="text-base font-semibold tracking-tight text-foreground">4. Third-Party Services</h2>
							<div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
								<p>
									We do not sell, rent, or trade your personal information. To run the application, data is processed by trusted
									infrastructure providers:
								</p>
								<ul className="list-disc space-y-1.5 pl-5">
									<li>
										<strong className="font-medium text-foreground">Supabase:</strong> Hosts our database, authentication service, and
										player/team avatar storage.
									</li>
									<li>
										<strong className="font-medium text-foreground">GitHub:</strong> Provides OAuth authentication when you choose to sign
										in.
									</li>
									<li>
										<strong className="font-medium text-foreground">Vercel:</strong> Hosts the web application and backend API.
									</li>
									<li>
										<strong className="font-medium text-foreground">Google Analytics:</strong> Provides aggregate site traffic analytics in
										production.
									</li>
								</ul>
							</div>
						</section>

						<section className="space-y-2.5">
							<h2 className="text-base font-semibold tracking-tight text-foreground">5. Data Retention and Your Choices</h2>
							<div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
								<p>
									Authentication data is retained only while your account exists in our authentication provider. You may sign out at any
									time from the Account page, which clears your local browser session.
								</p>
								<p>
									If you are a Ghurki Cricket community member and would like your account record, player profile, or photo updated or
									removed, please reach out to the club administrator directly.
								</p>
							</div>
						</section>

						<section className="space-y-2.5">
							<h2 className="text-base font-semibold tracking-tight text-foreground">6. Changes to This Policy</h2>
							<div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
								<p>
									We may update this Privacy Policy from time to time to reflect changes in our practices or services. The effective date at
									the top of this page indicates when the policy was last revised.
								</p>
							</div>
						</section>
					</div>
				</article>
			</PageLayout>
		);
	},
});
