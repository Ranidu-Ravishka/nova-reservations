import { redirect } from "next/navigation";

type BookingSearchParams = {
	hotel?: string;
	room?: string;
	checkin?: string;
	checkout?: string;
	checkIn?: string;
	checkOut?: string;
	adults?: string;
};

export default async function BookingPage({
	searchParams,
}: {
	searchParams: Promise<BookingSearchParams>;
}) {
	const query = await searchParams;
	const checkIn = (query.checkIn ?? query.checkin)?.slice(0, 10);
	const checkOut = (query.checkOut ?? query.checkout)?.slice(0, 10);
	const stayQuery = new URLSearchParams();

	if (checkIn) stayQuery.set("checkIn", checkIn);
	if (checkOut) stayQuery.set("checkOut", checkOut);
	if (query.adults) stayQuery.set("adults", query.adults);

	if (query.room) {
		const suffix = stayQuery.size ? `?${stayQuery.toString()}` : "";
		redirect(`/rooms/${encodeURIComponent(query.room)}${suffix}`);
	}

	if (query.hotel) {
		stayQuery.set("hotel", query.hotel);
		redirect(`/rooms?${stayQuery.toString()}`);
	}

	redirect("/rooms");
}
