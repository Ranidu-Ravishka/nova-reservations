"use client";

import { motion } from "framer-motion";
import { ArrowRight, Maximize, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { socket } from "@/lib/socket";
import type { ImageSet } from "@/types/images";

interface Room {
	_id: string;
	name: string;
	description: string;
	pricePerNight: number;
	occupancy?: number;
	capacity: number;
	size?: string;
	images: ImageSet;
	hotelId: string | { _id: string; name: string };
}

type AvailabilityResponse = {
	availableRooms: number;
};

const roomImagePlaceholder = "/placeholder.svg";
const configuredRoomImageHosts = new Set([
	"drive.google.com",
	"dynamic-media-cdn.tripadvisor.com",
	"img.freepik.com",
	"media.homesbydickerson.com",
	"movenpickresortcamranh.com",
	"sitecore-cd-imgr.shangri-la.com",
]);

function isAllowedRoomImageUrl(src: string): boolean {
	try {
		const url = new URL(src);
		const allowedHost =
			configuredRoomImageHosts.has(url.hostname) ||
			url.hostname === "cloudfront.net" ||
			url.hostname.endsWith(".cloudfront.net");

		return (
			url.protocol === "https:" &&
			!url.port &&
			!url.username &&
			!url.password &&
			allowedHost &&
			(url.hostname !== "sitecore-cd-imgr.shangri-la.com" ||
				url.pathname.startsWith("/MediaFiles/")) &&
			(url.hostname !== "media.homesbydickerson.com" ||
				url.pathname.startsWith("/390/"))
		);
	} catch {
		return false;
	}
}

function getRoomImageSources(images?: ImageSet | null): string[] {
	const sources: string[] = [];
	for (const image of [images?.listing, images?.hero]) {
		if (typeof image !== "string") continue;
		const src = image.trim();
		if (!src) continue;
		if (
			(src.startsWith("/") && !src.startsWith("//")) ||
			isAllowedRoomImageUrl(src)
		) {
			if (!sources.includes(src)) sources.push(src);
		}
	}

	if (!sources.includes(roomImagePlaceholder)) {
		sources.push(roomImagePlaceholder);
	}
	return sources;
}

export function RoomsListingSection() {
	const searchParams = useSearchParams();
	const hotelId = searchParams.get("hotel");
	const checkIn = searchParams.get("checkIn");
	const checkOut = searchParams.get("checkOut");
	const adultsParam = searchParams.get("adults");
	const adults = adultsParam ? Number(adultsParam) : 1;

	const [rooms, setRooms] = useState<Room[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [availabilityByRoom, setAvailabilityByRoom] = useState<
		Record<string, number>
	>({});

	const loadRooms = useCallback(async () => {
		setLoading(true);
		setError(null);

		if (!Number.isInteger(adults) || adults < 1) {
			setError(
				"The guest count is invalid. Search again with at least one guest.",
			);
			setLoading(false);
			return;
		}

		if (Boolean(checkIn) !== Boolean(checkOut)) {
			setError("Both check-in and check-out dates are required.");
			setLoading(false);
			return;
		}

		if (checkIn && checkOut) {
			const arrival = new Date(`${checkIn}T00:00:00`);
			const departure = new Date(`${checkOut}T00:00:00`);
			const today = new Date();
			today.setHours(0, 0, 0, 0);

			if (
				Number.isNaN(arrival.getTime()) ||
				Number.isNaN(departure.getTime()) ||
				arrival < today ||
				departure <= arrival
			) {
				setError("Choose valid future dates for your stay.");
				setLoading(false);
				return;
			}
		}

		try {
			const query = new URLSearchParams();
			if (hotelId) query.set("hotelId", hotelId);
			const response = await fetch(
				`/api/rooms${query.size ? `?${query.toString()}` : ""}`,
				{ cache: "no-store" },
			);
			if (!response.ok) throw new Error("Rooms could not be loaded.");

			const data = (await response.json()) as Room[];
			const capacityMatches = data.filter((room) => room.capacity >= adults);

			if (!checkIn || !checkOut) {
				setRooms(capacityMatches);
				setAvailabilityByRoom({});
				return;
			}

			const availability = await Promise.all(
				capacityMatches.map(async (room) => {
					const result = await fetch("/api/availability/check", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							roomTypeId: room._id,
							checkIn,
							checkOut,
						}),
					});
					if (!result.ok) {
						throw new Error(
							"Availability could not be checked. Please try again.",
						);
					}
					return {
						roomId: room._id,
						availableRooms: ((await result.json()) as AvailabilityResponse)
							.availableRooms,
					};
				}),
			);
			const nextAvailability = Object.fromEntries(
				availability.map(({ roomId, availableRooms }) => [
					roomId,
					availableRooms,
				]),
			);
			setAvailabilityByRoom(nextAvailability);
			setRooms(
				capacityMatches.filter((room) => (nextAvailability[room._id] ?? 0) > 0),
			);
		} catch (cause: unknown) {
			setError(
				cause instanceof Error ? cause.message : "Rooms could not be loaded.",
			);
			setRooms([]);
		} finally {
			setLoading(false);
		}
	}, [adults, checkIn, checkOut, hotelId]);

	useEffect(() => {
		void loadRooms();
	}, [loadRooms]);

	useEffect(() => {
		if (!socket.connected) socket.connect();
		const handler = () => void loadRooms();
		socket.on("availability:update", handler);
		return () => {
			socket.off("availability:update", handler);
		};
	}, [loadRooms]);

	const stayQuery = new URLSearchParams();
	if (checkIn) stayQuery.set("checkIn", checkIn);
	if (checkOut) stayQuery.set("checkOut", checkOut);
	if (adultsParam) stayQuery.set("adults", adultsParam);
	const detailQuery = stayQuery.size ? `?${stayQuery.toString()}` : "";

	if (loading) {
		return (
			<section className="min-h-[65vh] bg-cream px-5 py-16 sm:px-8 lg:px-12">
				<div className="mx-auto max-w-7xl">
					<div className="mb-8 h-8 w-64 animate-pulse rounded bg-charcoal/10" />
					<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
						{["room-skeleton-1", "room-skeleton-2", "room-skeleton-3"].map(
							(key) => (
								<div
									key={key}
									className="overflow-hidden rounded-3xl border border-charcoal/10 bg-white"
								>
									<div className="aspect-[4/3] animate-pulse bg-charcoal/10" />
									<div className="space-y-3 p-5">
										<div className="h-5 w-2/3 animate-pulse rounded bg-charcoal/10" />
										<div className="h-4 w-full animate-pulse rounded bg-charcoal/10" />
									</div>
								</div>
							),
						)}
					</div>
				</div>
			</section>
		);
	}

	return (
		<section className="min-h-[65vh] bg-cream px-5 py-16 sm:px-8 lg:px-12">
			<div className="mx-auto max-w-7xl">
				<div className="mb-10 flex flex-wrap items-end justify-between gap-5">
					<div>
						<p className="text-sm font-medium uppercase tracking-[0.2em] text-gold">
							Find your room
						</p>
						<h1 className="mt-3 font-serif text-4xl text-charcoal sm:text-5xl">
							Rooms &amp; suites
						</h1>
						<p className="mt-3 max-w-2xl text-muted-foreground">
							{checkIn && checkOut
								? `${checkIn} to ${checkOut} · ${adults} guest${adults === 1 ? "" : "s"}`
								: "Browse rooms across the Nova collection."}
						</p>
					</div>
					{hotelId ? (
						<Link
							href={`/hotels/${hotelId}`}
							className="text-sm font-medium text-gold underline underline-offset-4"
						>
							Back to hotel
						</Link>
					) : null}
				</div>

				{error ? (
					<div
						role="alert"
						className="rounded-2xl border border-destructive/20 bg-white p-6 text-destructive"
					>
						<p>{error}</p>
						<button
							type="button"
							onClick={() => void loadRooms()}
							className="mt-3 font-medium underline underline-offset-4"
						>
							Try again
						</button>
					</div>
				) : rooms.length === 0 ? (
					<div className="rounded-3xl border border-charcoal/10 bg-white px-6 py-16 text-center">
						<h2 className="font-serif text-2xl text-charcoal">
							No matching rooms
						</h2>
						<p className="mx-auto mt-3 max-w-md text-muted-foreground">
							There are no rooms matching these dates and guest count. Try
							different dates or browse all stays.
						</p>
						<Link
							href="/hotels"
							className="mt-6 inline-flex rounded-full bg-gold px-5 py-3 text-sm font-medium text-white"
						>
							Explore hotels
						</Link>
					</div>
				) : (
					<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
						{rooms.map((room, index) => (
							<motion.article
								key={room._id}
								initial={{ opacity: 0, y: 16 }}
								whileInView={{ opacity: 1, y: 0 }}
								transition={{
									duration: 0.35,
									delay: Math.min(index * 0.05, 0.2),
								}}
								viewport={{ once: true }}
							>
								<Link
									href={`/rooms/${room._id}${detailQuery}`}
									className="group block h-full overflow-hidden rounded-3xl border border-charcoal/10 bg-white shadow-sm transition-shadow hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
								>
									<div className="relative aspect-[4/3] overflow-hidden bg-muted">
										<Image
											src={
												getRoomImageSources(room.images)[0] ??
												roomImagePlaceholder
											}
											data-fallback-index={0}
											alt={room.name}
											fill
											sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
											className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
											onError={(event) => {
												const image = event.currentTarget;
												const nextIndex =
													Number(image.dataset.fallbackIndex ?? 0) + 1;
												const nextSrc = getRoomImageSources(room.images)[
													nextIndex
												];
												if (!nextSrc) return;
												image.dataset.fallbackIndex = String(nextIndex);
												image.srcset = "";
												image.src = nextSrc;
											}}
										/>
										{availabilityByRoom[room._id] !== undefined ? (
											<span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium text-charcoal shadow-sm">
												{availabilityByRoom[room._id]} available
											</span>
										) : null}
									</div>
									<div className="p-5">
										<h2 className="font-serif text-2xl text-charcoal">
											{room.name}
										</h2>
										<p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
											{room.description}
										</p>
										<div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
											<span className="inline-flex items-center gap-1.5">
												<Users aria-hidden="true" className="h-4 w-4" />
												{room.capacity} guests
											</span>
											{room.size ? (
												<span className="inline-flex items-center gap-1.5">
													<Maximize aria-hidden="true" className="h-4 w-4" />
													{room.size}
												</span>
											) : null}
										</div>
										<div className="mt-5 flex items-end justify-between border-t border-border pt-4">
											<p className="tabular-nums text-charcoal">
												<span className="font-serif text-2xl">
													${room.pricePerNight}
												</span>
												<span className="text-sm text-muted-foreground">
													{" "}
													/ night
												</span>
											</p>
											<span className="inline-flex items-center gap-1 text-sm font-medium text-gold">
												Details{" "}
												<ArrowRight aria-hidden="true" className="h-4 w-4" />
											</span>
										</div>
									</div>
								</Link>
							</motion.article>
						))}
					</div>
				)}
			</div>
		</section>
	);
}
