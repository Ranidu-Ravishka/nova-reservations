import { createHash, randomBytes } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { Types } from "mongoose";

export const SESSION_COOKIE = "nova_session";
export const CSRF_COOKIE = "nova_csrf";

type SessionUser = {
	_id: Types.ObjectId;
	role: string;
	sessionVersion: number;
};

export function hashSecret(value: string): string {
	return createHash("sha256").update(value).digest("hex");
}

export function createOpaqueToken(): string {
	return randomBytes(32).toString("base64url");
}

export function getCookie(request: Request, name: string): string | undefined {
	const cookieHeader = request.headers.cookie;
	if (!cookieHeader) return undefined;

	for (const item of cookieHeader.split(";")) {
		const separator = item.indexOf("=");
		if (separator < 0 || item.slice(0, separator).trim() !== name) continue;
		try {
			return decodeURIComponent(item.slice(separator + 1).trim());
		} catch {
			return undefined;
		}
	}

	return undefined;
}

function secureCookieOptions() {
	const production = process.env.NODE_ENV === "production";
	return {
		path: "/",
		secure: production,
		sameSite: production ? ("none" as const) : ("lax" as const),
	};
}

export function setSessionCookie(response: Response, user: SessionUser): void {
	const secret = process.env.JWT_SECRET || "";
	if (Buffer.byteLength(secret) < 32) {
		throw new Error("JWT_SECRET must contain at least 32 bytes");
	}
	const configuredExpiry = process.env.JWT_EXPIRES_IN || "1d";
	const expiryMatch = /^(\d+)(s|m|h|d)$/.exec(configuredExpiry);
	const unitSeconds: Record<string, number> = {
		s: 1,
		m: 60,
		h: 60 * 60,
		d: 60 * 60 * 24,
	};
	const expiryUnit = expiryMatch?.[2] ?? "";
	if (!expiryMatch || Number(expiryMatch[1]) < 1 || !unitSeconds[expiryUnit]) {
		throw new Error("JWT_EXPIRES_IN must be a positive s, m, h, or d duration");
	}
	const expiresIn = Number(expiryMatch[1]) * unitSeconds[expiryUnit];

	const token = jwt.sign(
		{
			id: user._id.toString(),
			role: user.role,
			sessionVersion: user.sessionVersion,
		},
		secret,
		{ expiresIn },
	);

	response.cookie(SESSION_COOKIE, token, {
		...secureCookieOptions(),
		httpOnly: true,
		maxAge: expiresIn * 1000,
	});
}

export function clearSessionCookie(response: Response): void {
	response.clearCookie(SESSION_COOKIE, {
		...secureCookieOptions(),
		httpOnly: true,
	});
}

export function setCsrfCookie(response: Response, token: string): void {
	response.cookie(CSRF_COOKIE, token, {
		...secureCookieOptions(),
		httpOnly: false,
		maxAge: 24 * 60 * 60 * 1000,
	});
}

export function csrfProtection(
	request: Request,
	response: Response,
	next: NextFunction,
): void {
	if (["GET", "HEAD", "OPTIONS"].includes(request.method.toUpperCase())) {
		next();
		return;
	}

	const origin = request.get("origin");
	if (origin && !isAllowedOrigin(origin)) {
		response.status(403).json({ message: "Origin is not allowed" });
		return;
	}

	if (getCookie(request, SESSION_COOKIE)) {
		const cookieToken = getCookie(request, CSRF_COOKIE);
		const headerToken = request.get("x-csrf-token");
		if (!cookieToken || !headerToken || cookieToken !== headerToken) {
			response.status(403).json({ message: "Invalid CSRF token" });
			return;
		}
	}

	next();
}

export function isAllowedOrigin(origin: string): boolean {
	const configuredOrigins = [
		process.env.FRONTEND_URL,
		process.env.WEB_APP_URL,
		process.env.ADMIN_APP_URL,
		...(process.env.ALLOWED_ORIGINS || "").split(","),
	];
	const defaults = [
		"http://localhost:3000",
		"http://127.0.0.1:3000",
		"http://localhost:3001",
		"http://127.0.0.1:3001",
	];
	const allowed = [...defaults, ...configuredOrigins]
		.filter((value): value is string => Boolean(value))
		.map((value) => value.trim().replace(/\/+$/, ""));

	return allowed.includes(origin.replace(/\/+$/, ""));
}
