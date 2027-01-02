import axios, { type InternalAxiosRequestConfig } from "axios";
import { API_BASE_URL } from "./config";

/* ---------------- AXIOS INSTANCE ---------------- */

export const api = axios.create({
	baseURL: typeof window === "undefined" ? `${API_BASE_URL}/api` : "/api",
	withCredentials: true,
});

export const AUTH_STATE_CHANGED_EVENT = "nova:auth-state-changed";

export function notifyAuthStateChanged(): void {
	if (typeof window !== "undefined") {
		window.dispatchEvent(new Event(AUTH_STATE_CHANGED_EVENT));
	}
}

let csrfToken: string | null = null;
let csrfRequest: Promise<string> | null = null;

api.interceptors.request.use(
	async (config: InternalAxiosRequestConfig) => {
		const method = config.method?.toUpperCase();
		if (
			typeof window !== "undefined" &&
			method &&
			!["GET", "HEAD", "OPTIONS"].includes(method)
		) {
			if (!csrfToken) {
				csrfRequest ??= api
					.get<{ csrfToken: string }>("/auth/csrf")
					.then(({ data }) => data.csrfToken)
					.finally(() => {
						csrfRequest = null;
					});
				csrfToken = await csrfRequest;
			}
			config.headers.set("X-CSRF-Token", csrfToken);
		}
		return config;
	},
	(error) => Promise.reject(error),
);

/* ---------------- AUTH ---------------- */

export async function loginUser(email: string, password: string) {
	const res = await api.post("/auth/login", {
		email,
		password,
		audience: "customer",
	});
	return res.data;
}

/* ---------------- HOTELS ---------------- */

export async function fetchHotels() {
	try {
		const res = await fetch(`${API_BASE_URL}/api/hotels`, {
			cache: "no-store",
		});

		if (!res.ok) {
			return [];
		}

		return res.json();
	} catch {
		return [];
	}
}

export async function fetchHotelById(id: string) {
	if (!id || id === "undefined") return null;
	try {
		const res = await fetch(
			`${API_BASE_URL}/api/hotels/${encodeURIComponent(id)}`,
			{
				cache: "no-store",
			},
		);

		if (!res.ok) {
			return null;
		}

		return res.json();
	} catch {
		return null;
	}
}

/* ---------------- ROOMS ---------------- */

export async function fetchRoomById(id: string) {
	if (!id || id === "undefined") return null;
	try {
		const res = await fetch(
			`${API_BASE_URL}/api/rooms/${encodeURIComponent(id)}`,
			{
				cache: "no-store",
			},
		);

		if (!res.ok) {
			return null; // ✅ DO NOT THROW
		}

		return res.json();
	} catch {
		return null;
	}
}

export async function fetchRoomsByHotel(hotelId: string) {
	if (!hotelId || hotelId === "undefined") return [];
	try {
		const res = await fetch(
			`${API_BASE_URL}/api/rooms?hotelId=${encodeURIComponent(hotelId)}`,
			{
				cache: "no-store",
			},
		);

		if (!res.ok) {
			return [];
		}

		return res.json();
	} catch {
		return [];
	}
}

/* ---------------- RESERVATIONS ---------------- */

export async function createReservation(payload: {
	roomTypeId: string;
	checkIn: string;
	checkOut: string;
	adults: number;
	roomsBooked: number;
}) {
	const res = await api.post("/reservations", payload);
	return res.data;
}

export async function fetchReservationById(id: string) {
	if (!id || id === "undefined") return null;
	try {
		const res = await fetch(
			`${API_BASE_URL}/api/reservations/${encodeURIComponent(id)}`,
			{
				cache: "no-store",
			},
		);

		if (!res.ok) return null;
		return res.json();
	} catch {
		return null;
	}
}

export async function checkRoomAvailability(payload: {
	roomTypeId: string;
	checkIn: string;
	checkOut: string;
}) {
	const res = await api.post("/availability/check", payload);
	return res.data;
}

/* ---------------- TRANSPORT ---------------- */

export type TransportService = {
	_id: string;
	type: string;
	price: number;
	route: string;
	capacity: number;
	createdAt?: string;
	updatedAt?: string;
};

export async function fetchTransports(): Promise<TransportService[]> {
	try {
		const res = await fetch(`${API_BASE_URL}/api/transports`, {
			cache: "no-store",
		});
		if (!res.ok) return [];
		return res.json();
	} catch {
		return [];
	}
}

export type CreateTransportRequestPayload = {
	transportId: string;
	name: string;
	email: string;
	phone: string;
	pickupLocation?: string;
	dropoffLocation?: string;
	pickupDate?: string;
	passengers?: number;
	notes?: string;
};

export type TransportRequest = {
	_id: string;
	transportId: string;
	name: string;
	email: string;
	phone: string;
	pickupLocation?: string;
	dropoffLocation?: string;
	pickupDate?: string;
	passengers?: number;
	notes?: string;
	status?: "PENDING" | "CONFIRMED" | "CANCELLED";
	createdAt?: string;
	updatedAt?: string;
};

export async function createTransportRequest(
	payload: CreateTransportRequestPayload,
) {
	const res = await api.post<TransportRequest>("/transport-requests", payload);
	return res.data;
}
