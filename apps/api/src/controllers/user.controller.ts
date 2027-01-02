import type { Request, Response } from "express";
import { Roles } from "../constants/roles";
import type { AuthRequest } from "../middleware/auth.middleware";
import { UserModel } from "../models/User";

export const createUser = async (req: Request, res: Response) => {
	const { name, email, password, role = Roles.CUSTOMER } = req.body;

	if (
		typeof name !== "string" ||
		!name.trim() ||
		typeof email !== "string" ||
		!email.trim() ||
		typeof password !== "string" ||
		password.length < 8 ||
		Buffer.byteLength(password, "utf8") > 72 ||
		![Roles.CUSTOMER, Roles.STAFF].includes(role)
	) {
		return res.status(400).json({ message: "Invalid user data" });
	}

	const user = await UserModel.create({
		name: name.trim(),
		email: email.trim().toLowerCase(),
		password,
		role,
	});

	return res.status(201).json({
		_id: user._id.toString(),
		name: user.name,
		email: user.email,
		role: user.role,
	});
};

export const getUsers = async (_: Request, res: Response) => {
	res.json(
		await UserModel.find({
			role: {
				$nin: [Roles.OWNER, Roles.ADMIN, Roles.RESERVATION_MANAGER],
			},
		}).select("-password"),
	);
};

export const updateUser = async (req: Request, res: Response) => {
	const updates: { name?: string; email?: string } = {};
	const { name, email } = req.body;

	if (name !== undefined) {
		if (typeof name !== "string" || !name.trim()) {
			return res.status(400).json({ message: "Invalid name" });
		}
		updates.name = name.trim();
	}

	if (email !== undefined) {
		if (typeof email !== "string" || !email.trim()) {
			return res.status(400).json({ message: "Invalid email" });
		}
		updates.email = email.trim().toLowerCase();
	}

	if (Object.keys(updates).length === 0) {
		return res
			.status(400)
			.json({ message: "No editable user fields provided" });
	}

	const user = await UserModel.findOneAndUpdate(
		{
			_id: req.params.id,
			role: {
				$nin: [Roles.OWNER, Roles.ADMIN, Roles.RESERVATION_MANAGER],
			},
		},
		updates,
		{ new: true, runValidators: true },
	).select("-password");

	if (!user) {
		return res.status(404).json({ message: "User not found" });
	}

	return res.json(user);
};

export const updateUserRole = async (req: AuthRequest, res: Response) => {
	const { role } = req.body;

	if (
		typeof role !== "string" ||
		![Roles.CUSTOMER, Roles.STAFF].includes(role as "CUSTOMER" | "STAFF")
	) {
		return res.status(400).json({ message: "Invalid role" });
	}

	const user = await UserModel.findOneAndUpdate(
		{
			_id: req.params.id,
			role: {
				$nin: [Roles.OWNER, Roles.ADMIN, Roles.RESERVATION_MANAGER],
			},
		},
		{ $set: { role }, $inc: { sessionVersion: 1 } },
		{ new: true, runValidators: true },
	).select("-password");

	if (!user) {
		return res.status(404).json({ message: "User not found" });
	}

	return res.json(user);
};

export const deleteUser = async (req: Request, res: Response) => {
	const user = await UserModel.findOneAndDelete({
		_id: req.params.id,
		role: {
			$nin: [Roles.OWNER, Roles.ADMIN, Roles.RESERVATION_MANAGER],
		},
	});
	if (!user) {
		return res.status(404).json({ message: "User not found" });
	}
	return res.json({ message: "User deleted" });
};
