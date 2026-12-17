import { createFileRoute } from "@tanstack/react-router";

import { PageLayout } from "@/components/layout/page-layout";
import { Separator } from "@/components/ui/separator";
import { seo } from "@/lib/seo";

const LAST_UPDATED = "December 12, 2026";

export const Route = createFileRoute("/_legal/terms-of-service")({
	head: () => seo("Terms of Service", "Terms and conditions for using Ghurki Cricket."),
	component: () => {
		return (
			<PageLayout title="Terms of Service">
				<article className="space-y-6">
					<header className="space-y-2">
						<p className="text-xs text-muted-foreground">Last updated: {LAST_UPDATED}</p>
						<p className="text-sm leading-relaxed text-muted-foreground">
							By accessing or using Ghurki Cricket (stats.alihamas.pk), you agree to be bound by these Terms of Service.
						</p>
					</header>
					<Separator />
					<div className="space-y-6">
						<section className="space-y-2.5">
							<h2 className="text-base font-semibold tracking-tight text-foreground">1. About the Service</h2>
							<div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
								<p>
									Ghurki Cricket is a community web application providing match records, batting, bowling, and fielding statistics, player
									and team comparisons, attendance logs, and shared match expense tracking for recreational and informational purposes.
								</p>
							</div>
						</section>

						<section className="space-y-2.5">
							<h2 className="text-base font-semibold tracking-tight text-foreground">2. Accounts and Access</h2>
							<div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
								<p>
									Most features of Ghurki Cricket are publicly accessible without signing in. Optional sign-in is provided via GitHub OAuth.
									You are responsible for safeguarding your GitHub account credentials and any activity carried out under your session.
								</p>
								<p>
									Administrative features, including data management tools, are restricted to authorized club administrators. Attempting to
									access restricted endpoints or elevate privileges without authorization is prohibited.
								</p>
							</div>
						</section>

						<section className="space-y-2.5">
							<h2 className="text-base font-semibold tracking-tight text-foreground">3. Acceptable Use</h2>
							<div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
								<p>When using Ghurki Cricket, you agree not to:</p>
								<ul className="list-disc space-y-1.5 pl-5">
									<li>Interfere with, disrupt, or place an unreasonable load on the application or its servers.</li>
									<li>Attempt to bypass authentication, access controls, or rate limits.</li>
									<li>Use automated scraping tools to harvest data in a way that degrades service availability.</li>
									<li>Use the service for any unlawful or harmful purpose.</li>
								</ul>
							</div>
						</section>

						<section className="space-y-2.5">
							<h2 className="text-base font-semibold tracking-tight text-foreground">4. Accuracy of Statistics and Records</h2>
							<div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
								<p>
									Match scores, player statistics, leaderboards, and shared expense figures are recorded on a best-effort basis by club
									administrators. While we strive for accuracy, records may occasionally contain scoring discrepancies, omissions, or delays
									and should be treated as informational community records.
								</p>
							</div>
						</section>

						<section className="space-y-2.5">
							<h2 className="text-base font-semibold tracking-tight text-foreground">5. Content and Intellectual Property</h2>
							<div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
								<p>
									The Ghurki Cricket website design, codebase, and compiled statistical views are provided for personal, non-commercial
									viewing and sharing within the community. You may share links and screenshots of match statistics for personal or
									community use.
								</p>
							</div>
						</section>

						<section className="space-y-2.5">
							<h2 className="text-base font-semibold tracking-tight text-foreground">6. Disclaimer of Warranties</h2>
							<div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
								<p>
									Ghurki Cricket is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of any kind,
									whether express or implied, including implied warranties of merchantability, fitness for a particular purpose, or
									uninterrupted availability.
								</p>
							</div>
						</section>

						<section className="space-y-2.5">
							<h2 className="text-base font-semibold tracking-tight text-foreground">7. Limitation of Liability</h2>
							<div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
								<p>
									To the fullest extent permitted by applicable law, Ghurki Cricket and its maintainers shall not be liable for any
									indirect, incidental, special, or consequential damages arising out of or related to your use of, or inability to use, the
									service.
								</p>
							</div>
						</section>

						<section className="space-y-2.5">
							<h2 className="text-base font-semibold tracking-tight text-foreground">8. Changes to These Terms</h2>
							<div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
								<p>
									We may revise these Terms of Service at any time by updating this page. Your continued use of Ghurki Cricket after any
									changes take effect constitutes acceptance of the revised terms.
								</p>
							</div>
						</section>
					</div>
				</article>
			</PageLayout>
		);
	},
});
