import { notFound } from "next/navigation";
import RoomDetailSection from "@/components/sections/rooms/room-detail-section";
import { fetchRoomById } from "@/lib/api";
import type { Room } from "@/types/room";

export default async function RoomPage({
	params,
	searchParams,
}: {
	params: Promise<{ id: string }>;
	searchParams: Promise<{
		checkIn?: string;
		checkOut?: string;
		adults?: string;
	}>;
}) {
	const [{ id }, query] = await Promise.all([params, searchParams]);

	if (!id) notFound();

	const room: Room | null = await fetchRoomById(id);

	if (!room) notFound();

	const parsedAdults = Number(query.adults);
	const initialAdults =
		Number.isInteger(parsedAdults) && parsedAdults > 0
			? Math.min(parsedAdults, room.capacity)
			: 1;

	return (
		<RoomDetailSection
			room={room}
			initialCheckIn={query.checkIn ?? ""}
			initialCheckOut={query.checkOut ?? ""}
			initialAdults={initialAdults}
		/>
	);
}
