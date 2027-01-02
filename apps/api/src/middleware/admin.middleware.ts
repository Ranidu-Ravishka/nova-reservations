import type { NextFunction, Response } from "express";
import { Roles } from "../constants/roles";
import type { AuthRequest } from "./auth.middleware";

export function requireAdmin(
	req: AuthRequest,
	res: Response,
	next: NextFunction,
) {
	const adminRoles = [
		Roles.OWNER,
		Roles.ADMIN,
		Roles.RESERVATION_MANAGER,
	] as const;
	if (!adminRoles.includes(req.user?.role as (typeof adminRoles)[number])) {
		return res.status(403).json({ message: "Admins only" });
	}
	next();
}

export function requireOwner(
	req: AuthRequest,
	res: Response,
	next: NextFunction,
) {
	if (req.user?.role !== Roles.OWNER) {
		return res.status(403).json({ message: "Owner access required" });
	}
	next();
}

export function requireAdminManager(
	req: AuthRequest,
	res: Response,
	next: NextFunction,
) {
	if (
		![Roles.OWNER, Roles.ADMIN].includes(req.user?.role as "OWNER" | "ADMIN")
	) {
		return res
			.status(403)
			.json({ message: "Administrator management access required" });
	}
	next();
}
