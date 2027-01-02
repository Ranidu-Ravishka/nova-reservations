"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import BookingSummary from "@/components/booking/booking-summary";
import { api } from "@/lib/api";

type Reservation = {
	_id: string;
	hotelName: string;
	roomName: string;
	checkIn: string;
	checkOut: string;
	totalPrice: number;
};

export default function BookingPage() {
	const params = useParams<{ id: string }>();
	const router = useRouter();
	const [reservation, setReservation] = useState<Reservation | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		if (!params?.id) return;
		api
			.get<Reservation>(`/reservations/${params.id}`)
			.then(({ data }) => setReservation(data))
			.catch(() => {
				router.push("/login");
			})
			.finally(() => setLoading(false));
	}, [params, router]);

	if (loading) {
		return (
			<div className="min-h-screen flex items-center justify-center">
				Loading reservation…
			</div>
		);
	}

	if (!reservation) {
		return (
			<div className="min-h-screen flex items-center justify-center">
				Reservation not found.
			</div>
		);
	}

	return <BookingSummary reservation={reservation} />;
}
