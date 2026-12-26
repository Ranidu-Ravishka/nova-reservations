import { ArrowRight, CalendarDays, Compass } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
	title: "Contact | NOVA Reservations",
	description: "Find help with a Nova reservation or explore available stays.",
};

export default function ContactPage() {
	return (
		<main className="min-h-screen bg-cream px-6 pb-20 pt-32 text-charcoal lg:px-8">
			<section className="mx-auto max-w-5xl">
				<p className="text-xs font-medium uppercase tracking-[0.24em] text-primary">
					We&apos;re here to help
				</p>
				<h1 className="mt-4 max-w-3xl font-serif text-4xl font-semibold leading-tight md:text-6xl">
					Make your next step a little simpler.
				</h1>
				<p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">
					Manage an existing reservation or explore the stays and services
					currently available through Nova.
				</p>

				<div className="mt-10 grid gap-4 md:grid-cols-2">
					<article className="rounded-3xl border border-border bg-white p-7 shadow-sm md:p-9">
						<div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary">
							<CalendarDays aria-hidden="true" className="h-5 w-5" />
						</div>
						<h2 className="mt-6 font-serif text-2xl font-semibold">
							Already booked?
						</h2>
						<p className="mt-3 min-h-14 text-sm leading-6 text-muted-foreground">
							Sign in to review your reservation details and booking status.
						</p>
						<Button
							asChild
							className="mt-6 rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
						>
							<Link href="/profile/reservations">
								View my reservations
								<ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" />
							</Link>
						</Button>
					</article>

					<article className="rounded-3xl border border-border bg-white p-7 shadow-sm md:p-9">
						<div className="grid h-12 w-12 place-items-center rounded-2xl bg-secondary text-charcoal">
							<Compass aria-hidden="true" className="h-5 w-5" />
						</div>
						<h2 className="mt-6 font-serif text-2xl font-semibold">
							Planning a stay?
						</h2>
						<p className="mt-3 min-h-14 text-sm leading-6 text-muted-foreground">
							Browse available rooms and check inventory for your travel dates.
						</p>
						<Button
							asChild
							variant="outline"
							className="mt-6 rounded-full border-charcoal/20"
						>
							<Link href="/rooms">
								Explore rooms
								<ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" />
							</Link>
						</Button>
					</article>
				</div>

				<p className="mt-8 rounded-2xl border border-border bg-white/70 p-5 text-sm leading-6 text-muted-foreground">
					Direct contact requests are not available because this deployment does
					not have a support address or message service configured.
				</p>
			</section>
		</main>
	);
}
