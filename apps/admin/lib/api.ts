import axios, { type InternalAxiosRequestConfig } from "axios";

/* ---------------- BASE URL ---------------- */

export const API_BASE_URL =
	process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

/* ---------------- AXIOS INSTANCE ---------------- */

export const api = axios.create({
	baseURL: "/api",
	withCredentials: true, // required if you use cookies or sessions
});

let csrfToken: string | null = null;
let csrfRequest: Promise<string> | null = null;

/* ---------------- REQUEST INTERCEPTOR ---------------- */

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
