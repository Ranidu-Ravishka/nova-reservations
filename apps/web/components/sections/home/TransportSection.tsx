"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CarFront, MapPin, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

interface TransportService {
	_id: string;
	type: string;
	price: number;
	route: string;
	capacity: number;
}

export default function TransportSection() {
	const reduceMotion = useReducedMotion();
	const [services, setServices] = useState<TransportService[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;

		fetch("/api/transports", { cache: "no-store" })
			.then(async (response) => {
				if (!response.ok)
					throw new Error("Transport services are unavailable.");
				return (await response.json()) as TransportService[];
			})
			.then((data) => {
				if (!cancelled) setServices(data);
			})
			.catch((cause: unknown) => {
				if (!cancelled) {
					setError(
						cause instanceof Error
							? cause.message
							: "Transport services are unavailable.",
					);
				}
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});

		return () => {
			cancelled = true;
		};
	}, []);

	return (
		<section className="bg-charcoal py-20 text-ivory sm:py-28">
			<div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16 lg:px-12">
				<div>
					<p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber">
						Travel beyond your stay
					</p>
					<h2 className="mt-4 font-serif text-4xl leading-tight text-balance sm:text-5xl">
						Transport, shaped around your journey.
					</h2>
					<p className="mt-5 max-w-xl leading-7 text-ivory/70">
						Explore the transport services currently offered and send a request
						with your trip details.
					</p>
					<Link
						href="/transport"
						className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-amber px-6 font-semibold text-charcoal transition-colors hover:bg-amber/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber"
					>
						View transport services
						<ArrowRight aria-hidden="true" className="h-4 w-4" />
					</Link>
				</div>

				<div className="relative min-h-[24rem] overflow-hidden rounded-[2rem] bg-white/5 sm:min-h-[30rem]">
					<Image
						src="/luxury-transport-hero-sri-lanka-scenic-road.jpg"
						alt="A scenic road through Sri Lanka"
						fill
						sizes="(min-width: 1024px) 55vw, 100vw"
						className="object-cover"
					/>
					<div className="absolute inset-0 bg-linear-to-t from-charcoal/95 via-charcoal/25 to-transparent" />
					<motion.div
						initial={reduceMotion ? false : { opacity: 0, y: 14 }}
						whileInView={{ opacity: 1, y: 0 }}
						viewport={{ once: true }}
						transition={{ duration: reduceMotion ? 0 : 0.35 }}
						className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/15 bg-charcoal/90 p-5 backdrop-blur-md sm:inset-x-6 sm:bottom-6 sm:p-6"
					>
						<div className="flex items-center justify-between gap-4">
							<h3 className="font-serif text-2xl">Available services</h3>
							<CarFront aria-hidden="true" className="h-5 w-5 text-amber" />
						</div>
						{loading ? (
							<p className="mt-3 text-sm text-ivory/70">
								Loading current services…
							</p>
						) : error ? (
							<output className="mt-3 text-sm text-ivory/80">{error}</output>
						) : services.length === 0 ? (
							<p className="mt-3 text-sm text-ivory/70">
								No transport services are listed at the moment.
							</p>
						) : (
							<ul className="mt-4 divide-y divide-white/10">
								{services.slice(0, 3).map((service) => (
									<li
										key={service._id}
										className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 py-3 first:pt-0 last:pb-0"
									>
										<div className="min-w-0">
											<p className="font-medium">{service.type}</p>
											<p className="mt-1 flex items-center gap-1.5 text-sm text-ivory/65">
												<MapPin aria-hidden="true" className="h-3.5 w-3.5" />
												{service.route}
											</p>
										</div>
										<div className="text-right">
											<p className="tabular-nums font-medium">
												${service.price}
											</p>
											<p className="mt-1 flex items-center justify-end gap-1 text-xs text-ivory/65">
												<Users aria-hidden="true" className="h-3.5 w-3.5" />
												{service.capacity}
											</p>
										</div>
									</li>
								))}
							</ul>
						)}
					</motion.div>
				</div>
			</div>
		</section>
	);
}
