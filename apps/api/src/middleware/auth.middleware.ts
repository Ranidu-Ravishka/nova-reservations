import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { Types } from "mongoose";
import { Roles } from "../constants/roles";
import { UserModel } from "../models/User";
import { getCookie, SESSION_COOKIE } from "../services/auth.service";

/* ---------- EXTENDED REQUEST ---------- */
export interface AuthRequest extends Request {
	user?: {
		id: string;
		role: string;
	};
}

/* ---------- AUTH MIDDLEWARE ---------- */
export function requireAuth(
	req: AuthRequest,
	res: Response,
	next: NextFunction,
): void {
	void (async () => {
		const authHeader = req.headers.authorization;
		const bearerToken = authHeader?.startsWith("Bearer ")
			? authHeader.slice("Bearer ".length)
			: undefined;
		const token = getCookie(req, SESSION_COOKIE) || bearerToken;
		if (!token) {
			res.status(401).json({ message: "Unauthorized" });
			return;
		}

		const jwtSecret = process.env.JWT_SECRET;
		if (!jwtSecret) {
			throw new Error("JWT_SECRET not set");
		}

		try {
			const decoded = jwt.verify(token, jwtSecret) as JwtPayload;
			if (
				typeof decoded === "string" ||
				!decoded ||
				typeof decoded.id !== "string" ||
				!Types.ObjectId.isValid(decoded.id) ||
				typeof decoded.role !== "string" ||
				!Object.values(Roles).includes(
					decoded.role as (typeof Roles)[keyof typeof Roles],
				)
			) {
				res.status(401).json({ message: "Invalid token payload" });
				return;
			}

			const user = await UserModel.findById(decoded.id).select(
				"+sessionVersion",
			);
			const sessionVersionIsCurrent =
				typeof decoded.sessionVersion === "number"
					? user?.sessionVersion === decoded.sessionVersion
					: decoded.sessionVersion === undefined && user?.sessionVersion === 0;
			if (
				!user ||
				user.status !== "ACTIVE" ||
				user.role !== decoded.role ||
				!sessionVersionIsCurrent
			) {
				res.status(401).json({ message: "Session is no longer active" });
				return;
			}

			req.user = { id: decoded.id, role: decoded.role };
			next();
		} catch (error) {
			if (error instanceof jwt.JsonWebTokenError) {
				res.status(401).json({ message: "Invalid token" });
				return;
			}
			next(error);
		}
	})().catch(next);
}

export function optionalAuth(
	req: AuthRequest,
	res: Response,
	next: NextFunction,
): void {
	const hasSession =
		Boolean(getCookie(req, SESSION_COOKIE)) ||
		Boolean(req.headers.authorization?.startsWith("Bearer "));
	if (!hasSession) {
		next();
		return;
	}
	requireAuth(req, res, next);
}
