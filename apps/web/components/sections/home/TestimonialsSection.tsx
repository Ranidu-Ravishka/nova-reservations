"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

interface Review {
	_id: string;
	userId?: { name?: string } | string;
	hotelId: string;
	rating: number;
	comment?: string;
}

interface Hotel {
	_id: string;
	name: string;
}

export default function TestimonialsSection() {
	const reduceMotion = useReducedMotion();
	const [reviews, setReviews] = useState<Review[]>([]);
	const [hotelNames, setHotelNames] = useState<Record<string, string>>({});
	const [currentIndex, setCurrentIndex] = useState(0);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;

		Promise.all([
			fetch("/api/reviews", { cache: "no-store" }),
			fetch("/api/hotels", { cache: "no-store" }),
		])
			.then(async ([reviewResponse, hotelResponse]) => {
				if (!reviewResponse.ok || !hotelResponse.ok) {
					throw new Error("Guest stories are temporarily unavailable.");
				}
				return Promise.all([
					reviewResponse.json() as Promise<Review[]>,
					hotelResponse.json() as Promise<Hotel[]>,
				]);
			})
			.then(([reviewData, hotels]) => {
				if (cancelled) return;
				setReviews(reviewData);
				setHotelNames(
					Object.fromEntries(hotels.map((hotel) => [hotel._id, hotel.name])),
				);
			})
			.catch((cause: unknown) => {
				if (!cancelled) {
					setError(
						cause instanceof Error
							? cause.message
							: "Guest stories are temporarily unavailable.",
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

	useEffect(() => {
		if (currentIndex >= reviews.length) setCurrentIndex(0);
	}, [currentIndex, reviews.length]);

	const move = (direction: -1 | 1) => {
		setCurrentIndex(
			(index) => (index + direction + reviews.length) % reviews.length,
		);
	};

	const review = reviews[currentIndex];
	const reviewer =
		typeof review?.userId === "object" ? review.userId?.name : undefined;
	const initials =
		reviewer
			?.trim()
			.split(/\s+/)
			.map((part) => part[0])
			.slice(0, 2)
			.join("")
			.toUpperCase() || "G";

	return (
		<section
			className="bg-cream py-20 sm:py-28"
			aria-labelledby="guest-stories"
		>
			<div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
				<div className="mx-auto max-w-2xl text-center">
					<p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">
						Guest stories
					</p>
					<h2
						id="guest-stories"
						className="mt-4 font-serif text-4xl text-charcoal text-balance sm:text-5xl"
					>
						Experiences, in their own words.
					</h2>
				</div>

				<div className="mx-auto mt-10 max-w-4xl">
					{loading ? (
						<div className="min-h-64 animate-pulse rounded-3xl border border-charcoal/10 bg-white">
							<span className="sr-only">Loading guest stories</span>
						</div>
					) : error ? (
						<output className="rounded-3xl border border-charcoal/10 bg-white p-8 text-center text-muted-foreground">
							{error}
						</output>
					) : reviews.length === 0 ? (
						<p className="rounded-3xl border border-charcoal/10 bg-white p-8 text-center text-muted-foreground">
							Guest reviews will appear here once visitors share their
							experiences.
						</p>
					) : (
						<div className="rounded-3xl border border-charcoal/10 bg-white p-7 shadow-sm sm:p-12">
							<AnimatePresence mode="wait">
								<motion.article
									key={review?._id}
									initial={reduceMotion ? false : { opacity: 0, y: 12 }}
									animate={{ opacity: 1, y: 0 }}
									exit={reduceMotion ? undefined : { opacity: 0, y: -12 }}
									transition={{ duration: reduceMotion ? 0 : 0.25 }}
									aria-live="polite"
								>
									<Quote aria-hidden="true" className="h-9 w-9 text-gold/35" />
									<div aria-hidden="true" className="mt-5 flex gap-1">
										{Array.from(
											{ length: Math.max(0, Math.min(review?.rating ?? 0, 5)) },
											(_, index) => (
												<Star
													key={`review-star-${index + 1}`}
													aria-hidden="true"
													className="h-4 w-4 fill-amber text-amber"
												/>
											),
										)}
									</div>
									<span className="sr-only">
										{review?.rating ?? 0} out of 5 stars
									</span>
									{review?.comment ? (
										<blockquote className="mt-5 font-serif text-2xl leading-relaxed text-charcoal sm:text-3xl">
											&ldquo;{review.comment}&rdquo;
										</blockquote>
									) : (
										<p className="mt-5 text-muted-foreground">
											Guest rating shared for this property.
										</p>
									)}
									<div className="mt-8 flex items-center gap-3">
										<span
											aria-hidden="true"
											className="grid h-11 w-11 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
										>
											{initials}
										</span>
										<div>
											<p className="font-medium text-charcoal">
												{reviewer || "Guest"}
											</p>
											<p className="text-sm text-muted-foreground">
												{hotelNames[review?.hotelId ?? ""] || "Nova property"}
											</p>
										</div>
									</div>
								</motion.article>
							</AnimatePresence>
							{reviews.length > 1 ? (
								<div className="mt-8 flex items-center justify-between border-t border-border pt-5">
									<p className="text-sm text-muted-foreground">
										{currentIndex + 1} of {reviews.length}
									</p>
									<div className="flex gap-2">
										<Button
											type="button"
											variant="outline"
											size="icon"
											onClick={() => move(-1)}
											aria-label="Previous guest review"
										>
											<ChevronLeft aria-hidden="true" className="h-4 w-4" />
										</Button>
										<Button
											type="button"
											variant="outline"
											size="icon"
											onClick={() => move(1)}
											aria-label="Next guest review"
										>
											<ChevronRight aria-hidden="true" className="h-4 w-4" />
										</Button>
									</div>
								</div>
							) : null}
						</div>
					)}
				</div>
			</div>
		</section>
	);
}
