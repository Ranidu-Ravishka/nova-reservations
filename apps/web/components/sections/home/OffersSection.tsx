"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, CalendarCheck2, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const bookingPrinciples = [
	{
		icon: CalendarCheck2,
		title: "Availability before you reserve",
		description:
			"Check your dates against current room inventory before moving forward.",
	},
	{
		icon: ShieldCheck,
		title: "A clear path to confirmation",
		description:
			"Your reservation is confirmed only after the payment provider verifies payment.",
	},
];

export default function OffersSection() {
	const reduceMotion = useReducedMotion();

	return (
		<section id="thoughtful-stays" className="bg-white py-20 sm:py-28">
			<div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20 lg:px-12">
				<motion.div
					initial={reduceMotion ? false : { opacity: 0, y: 18 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true }}
					transition={{ duration: reduceMotion ? 0 : 0.5 }}
				>
					<p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">
						Thoughtful by design
					</p>
					<h2 className="mt-4 max-w-xl font-serif text-4xl leading-tight text-charcoal text-balance sm:text-5xl">
						Good journeys begin with the details.
					</h2>
					<p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground">
						Compare real room details, choose your dates, and review your
						reservation before secure checkout.
					</p>
					<div className="mt-8 space-y-6">
						{bookingPrinciples.map(({ icon: Icon, title, description }) => (
							<div key={title} className="flex gap-4">
								<span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
									<Icon aria-hidden="true" className="h-5 w-5" />
								</span>
								<div>
									<h3 className="font-semibold text-charcoal">{title}</h3>
									<p className="mt-1 text-sm leading-6 text-muted-foreground">
										{description}
									</p>
								</div>
							</div>
						))}
					</div>
					<Link
						href="/rooms"
						className="mt-9 inline-flex items-center gap-2 font-medium text-gold transition-colors hover:text-gold-light"
					>
						Browse available rooms
						<ArrowUpRight aria-hidden="true" className="h-4 w-4" />
					</Link>
				</motion.div>

				<div className="relative min-h-[25rem] overflow-hidden rounded-[2rem] bg-cream sm:min-h-[32rem]">
					<Image
						src="/luxury-hotel-terrace-ocean-view-sunset.jpg"
						alt="Ocean view from a hotel terrace at sunset"
						fill
						sizes="(min-width: 1024px) 45vw, 100vw"
						className="object-cover"
					/>
					<div className="absolute inset-0 bg-linear-to-t from-charcoal/55 via-transparent to-transparent" />
					<p className="absolute bottom-6 left-6 max-w-xs font-serif text-2xl text-white sm:bottom-8 sm:left-8 sm:text-3xl">
						Make room for a slower kind of getaway.
					</p>
				</div>
			</div>
		</section>
	);
}
