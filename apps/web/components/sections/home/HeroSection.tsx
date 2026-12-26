"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { AvailabilitySearch } from "@/components/navbar/AvailabilitySearch";

export default function HeroSection() {
	const reduceMotion = useReducedMotion();

	return (
		<section
			aria-labelledby="hero-title"
			className="relative isolate flex min-h-[46rem] items-center overflow-hidden bg-charcoal pb-12 pt-24 sm:min-h-[50rem] sm:pb-16"
		>
			<div
				aria-hidden="true"
				className="absolute inset-0 -z-10 bg-cover bg-center"
				style={{
					backgroundImage:
						"url('/luxury-hotel-colombo-hero-skyline-ocean-view.jpg')",
				}}
			/>
			<div
				aria-hidden="true"
				className="absolute inset-0 -z-10 bg-linear-to-r from-charcoal/85 via-charcoal/55 to-charcoal/10"
			/>
			<div
				aria-hidden="true"
				className="absolute inset-0 -z-10 bg-linear-to-t from-charcoal/70 via-transparent to-charcoal/10"
			/>

			<div className="mx-auto w-full max-w-7xl px-5 pt-8 sm:px-8 lg:px-12">
				<motion.div
					initial={reduceMotion ? false : { opacity: 0, y: 18 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: reduceMotion ? 0 : 0.65 }}
					className="max-w-3xl"
				>
					<p className="text-sm font-medium uppercase tracking-[0.28em] text-amber">
						Thoughtful stays across Sri Lanka
					</p>
					<h1
						id="hero-title"
						className="mt-5 max-w-3xl font-serif text-5xl font-medium leading-[1.05] tracking-tight text-ivory text-balance sm:text-6xl md:text-7xl"
					>
						Find your place to{" "}
						<span className="italic text-amber">slow down.</span>
					</h1>
					<p className="mt-6 max-w-xl text-base leading-7 text-ivory/85 sm:text-lg">
						From city hideaways to quiet coastal retreats, explore stays made
						for the way you want to travel.
					</p>
				</motion.div>

				<motion.div
					initial={reduceMotion ? false : { opacity: 0, y: 18 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: reduceMotion ? 0 : 0.65, delay: 0.12 }}
					className="mt-10 max-w-6xl"
				>
					<AvailabilitySearch />
					<div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ivory/75">
						<span>Explore the collection</span>
						<Link
							href="/hotels"
							className="font-medium text-ivory underline decoration-amber/70 underline-offset-4 transition-colors hover:text-amber focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber"
						>
							View all hotels
						</Link>
					</div>
				</motion.div>
			</div>
		</section>
	);
}
