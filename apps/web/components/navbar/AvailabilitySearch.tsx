"use client";

import { CalendarDays, Loader2, MapPin, Search, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Hotel } from "@/types/hotel";

export function AvailabilitySearch() {
	const router = useRouter();
	const today = new Date().toISOString().slice(0, 10);
	const [hotels, setHotels] = useState<Hotel[]>([]);
	const [loadingHotels, setLoadingHotels] = useState(true);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [hotelId, setHotelId] = useState("");
	const [checkIn, setCheckIn] = useState("");
	const [checkOut, setCheckOut] = useState("");
	const [adults, setAdults] = useState(1);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;

		fetch("/api/hotels", { cache: "no-store" })
			.then(async (response) => {
				if (!response.ok) throw new Error("Could not load available hotels.");
				return (await response.json()) as Hotel[];
			})
			.then((data) => {
				if (!cancelled) setHotels(data);
			})
			.catch((cause: unknown) => {
				if (!cancelled) {
					setLoadError(
						cause instanceof Error
							? cause.message
							: "Could not load available hotels.",
					);
				}
			})
			.finally(() => {
				if (!cancelled) setLoadingHotels(false);
			});

		return () => {
			cancelled = true;
		};
	}, []);

	const search = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);

		if (!hotelId || !checkIn || !checkOut) {
			setError("Choose a hotel and both stay dates to search.");
			return;
		}

		const today = new Date();
		today.setHours(0, 0, 0, 0);
		if (new Date(`${checkIn}T00:00:00`) < today) {
			setError("Check-in cannot be in the past.");
			return;
		}
		if (checkOut <= checkIn) {
			setError("Check-out must be after check-in.");
			return;
		}
		if (!Number.isInteger(adults) || adults < 1) {
			setError("Enter at least one guest.");
			return;
		}

		const query = new URLSearchParams({
			hotel: hotelId,
			checkIn,
			checkOut,
			adults: String(adults),
		});
		router.push(`/rooms?${query.toString()}`);
	};

	return (
		<form
			onSubmit={search}
			className="w-full rounded-3xl border border-white/70 bg-white p-3 text-charcoal shadow-[0_24px_60px_rgba(23,33,43,0.16)] sm:p-4"
			aria-label="Search room availability"
		>
			<div className="grid gap-2 md:grid-cols-[1.25fr_1fr_1fr_0.8fr_auto] md:items-end">
				<label className="flex min-w-0 flex-col gap-1 rounded-2xl px-4 py-3 text-left transition-colors hover:bg-cream focus-within:bg-cream">
					<span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
						<MapPin aria-hidden="true" className="h-4 w-4 text-gold" />
						Hotel
					</span>
					<select
						value={hotelId}
						onChange={(event) => setHotelId(event.target.value)}
						required
						disabled={loadingHotels || hotels.length === 0}
						className="w-full bg-transparent text-sm font-medium outline-none disabled:text-muted-foreground"
					>
						<option value="">
							{loadingHotels ? "Loading hotels…" : "Choose a hotel"}
						</option>
						{hotels.map((hotel) => (
							<option key={hotel._id} value={hotel._id}>
								{hotel.name}
							</option>
						))}
					</select>
				</label>

				<label className="flex min-w-0 flex-col gap-1 rounded-2xl px-4 py-3 text-left transition-colors hover:bg-cream focus-within:bg-cream">
					<span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
						<CalendarDays aria-hidden="true" className="h-4 w-4 text-gold" />
						Check-in
					</span>
					<input
						type="date"
						value={checkIn}
						onChange={(event) => setCheckIn(event.target.value)}
						min={today}
						required
						className="min-w-0 bg-transparent text-sm font-medium outline-none"
					/>
				</label>

				<label className="flex min-w-0 flex-col gap-1 rounded-2xl px-4 py-3 text-left transition-colors hover:bg-cream focus-within:bg-cream">
					<span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
						<CalendarDays aria-hidden="true" className="h-4 w-4 text-gold" />
						Check-out
					</span>
					<input
						type="date"
						value={checkOut}
						onChange={(event) => setCheckOut(event.target.value)}
						min={checkIn || today}
						required
						className="min-w-0 bg-transparent text-sm font-medium outline-none"
					/>
				</label>

				<label className="flex min-w-0 flex-col gap-1 rounded-2xl px-4 py-3 text-left transition-colors hover:bg-cream focus-within:bg-cream">
					<span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
						<Users aria-hidden="true" className="h-4 w-4 text-gold" />
						Guests
					</span>
					<input
						type="number"
						min={1}
						value={adults}
						onChange={(event) => setAdults(Number(event.target.value))}
						required
						className="w-full bg-transparent text-sm font-medium outline-none"
						aria-label="Number of guests"
					/>
				</label>

				<Button
					type="submit"
					disabled={loadingHotels || hotels.length === 0}
					className="h-12 rounded-2xl bg-gold px-6 text-white hover:bg-gold-light md:h-full"
				>
					{loadingHotels ? (
						<Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
					) : (
						<Search aria-hidden="true" className="h-4 w-4" />
					)}
					Search stays
				</Button>
			</div>
			{loadError || (hotels.length === 0 && !loadingHotels) ? (
				<p role="alert" className="px-4 pt-2 text-sm text-destructive">
					{loadError ?? "No hotels are available to search right now."}
				</p>
			) : null}
			{error ? (
				<p role="alert" className="px-4 pt-2 text-sm text-destructive">
					{error}
				</p>
			) : null}
		</form>
	);
}
