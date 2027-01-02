import { timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import type { Request, Response } from "express";
import { OAuth2Client } from "google-auth-library";
import { Types } from "mongoose";
import { Roles } from "../constants/roles";
import type { AuthRequest } from "../middleware/auth.middleware";
import { AdminInvitation } from "../models/AdminInvitation";
import { UserModel } from "../models/User";
import {
	clearSessionCookie,
	createOpaqueToken,
	hashSecret,
	setCsrfCookie,
	setSessionCookie,
} from "../services/auth.service";
import {
	sendAdminInvitationEmail,
	sendPasswordResetEmail,
} from "../services/email.service";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const adminRoles = [
	Roles.OWNER,
	Roles.ADMIN,
	Roles.RESERVATION_MANAGER,
] as const;
const googleClient = new OAuth2Client();

type AuthAudience = "customer" | "admin";

function normalizeEmail(value: string): string {
	return value.trim().toLowerCase();
}

function getAuthAudience(value: unknown): AuthAudience | null {
	if (value === undefined || value === "customer") return "customer";
	return value === "admin" ? "admin" : null;
}

function isDuplicateKeyError(error: unknown): boolean {
	return Boolean(
		error &&
			typeof error === "object" &&
			"code" in error &&
			error.code === 11000,
	);
}

function verifiedProfilePicture(value: unknown): string | undefined {
	if (typeof value !== "string" || !value) return undefined;
	try {
		return new URL(value).protocol === "https:" ? value : undefined;
	} catch {
		return undefined;
	}
}

function validPassword(value: unknown): value is string {
	return (
		typeof value === "string" &&
		value.length >= 8 &&
		Buffer.byteLength(value, "utf8") <= 72
	);
}

function validatePasswordPair(
	password: unknown,
	confirmation: unknown,
): password is string {
	return validPassword(password) && password === confirmation;
}

function publicUser(user: {
	_id: Types.ObjectId;
	name: string;
	email: string;
	role: string;
	lastLoginAt?: Date;
	googleId?: string;
	profilePicture?: string;
}) {
	return {
		id: user._id.toString(),
		name: user.name,
		email: user.email,
		role: user.role,
		lastLoginAt: user.lastLoginAt,
		googleLinked: Boolean(user.googleId),
		profilePicture: user.profilePicture,
	};
}

function getAppUrl(audience: "customer" | "admin"): string | undefined {
	return audience === "admin"
		? process.env.ADMIN_APP_URL
		: process.env.WEB_APP_URL || process.env.FRONTEND_URL;
}

function issueSession(
	response: Response,
	user: Parameters<typeof setSessionCookie>[1],
): void {
	setSessionCookie(response, user);
}

export function csrfToken(_request: Request, response: Response) {
	const token = createOpaqueToken();
	setCsrfCookie(response, token);
	return response.json({ csrfToken: token });
}

export async function register(request: Request, response: Response) {
	const { name, email, password, confirmPassword } = request.body ?? {};
	if (
		typeof name !== "string" ||
		name.trim().length < 2 ||
		typeof email !== "string" ||
		!emailPattern.test(email.trim()) ||
		!validatePasswordPair(password, confirmPassword)
	) {
		return response
			.status(400)
			.json({ message: "Invalid registration details" });
	}

	try {
		const user = await UserModel.create({
			name: name.trim(),
			email: normalizeEmail(email),
			password,
			role: Roles.CUSTOMER,
		});
		issueSession(response, user);
		return response.status(201).json({ user: publicUser(user) });
	} catch (error: unknown) {
		if (
			error &&
			typeof error === "object" &&
			"code" in error &&
			error.code === 11000
		) {
			return response
				.status(409)
				.json({ message: "Email is already registered" });
		}
		throw error;
	}
}

export async function login(request: Request, response: Response) {
	const { email, password } = request.body ?? {};
	const realm = getAuthAudience(request.body?.audience);
	if (
		!realm ||
		typeof email !== "string" ||
		!emailPattern.test(email.trim()) ||
		typeof password !== "string"
	) {
		return response
			.status(400)
			.json({ message: "Email and password required" });
	}

	const user = await UserModel.findOne({
		email: normalizeEmail(email),
	}).select("+password +sessionVersion");

	if (
		!user ||
		user.status !== "ACTIVE" ||
		!user.password ||
		!(await user.comparePassword(password))
	) {
		return response.status(401).json({ message: "Invalid credentials" });
	}

	const isAdmin = adminRoles.includes(user.role as (typeof adminRoles)[number]);
	if ((realm === "admin") !== isAdmin) {
		return response.status(403).json({
			message:
				realm === "admin"
					? "This account is not authorized for the administrator console"
					: "Use the administrator console to sign in to this account",
		});
	}

	user.lastLoginAt = new Date();
	await user.save();
	issueSession(response, user);
	return response.json({ user: publicUser(user) });
}

export async function logout(request: AuthRequest, response: Response) {
	if (request.user?.id) {
		await UserModel.updateOne(
			{ _id: request.user.id },
			{ $inc: { sessionVersion: 1 } },
		);
	}
	clearSessionCookie(response);
	return response.status(204).end();
}

export async function currentUser(request: AuthRequest, response: Response) {
	if (!request.user?.id) {
		return response.status(401).json({ message: "Unauthorized" });
	}
	const user = await UserModel.findById(request.user.id).select("+googleId");
	if (!user || user.status !== "ACTIVE") {
		clearSessionCookie(response);
		return response.status(401).json({ message: "Unauthorized" });
	}
	return response.json({ user: publicUser(user) });
}

export async function requestPasswordReset(
	request: Request,
	response: Response,
) {
	const email = request.body?.email;
	if (typeof email !== "string" || !emailPattern.test(email.trim())) {
		return response
			.status(400)
			.json({ message: "Enter a valid email address" });
	}

	const user = await UserModel.findOne({
		email: normalizeEmail(email),
		status: "ACTIVE",
	});
	if (user) {
		const token = createOpaqueToken();
		user.passwordResetTokenHash = hashSecret(token);
		user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
		await user.save();
		const audience = adminRoles.includes(
			user.role as (typeof adminRoles)[number],
		)
			? "admin"
			: "customer";
		const appUrl = getAppUrl(audience);
		try {
			if (!appUrl) throw new Error("Application URL is not configured");
			await sendPasswordResetEmail(
				user.email,
				`${appUrl.replace(/\/+$/, "")}/reset-password?token=${encodeURIComponent(token)}`,
			);
		} catch {
			user.passwordResetTokenHash = undefined;
			user.passwordResetExpiresAt = undefined;
			await user.save();
			console.error(
				"Password reset email delivery failed; check email and application URL configuration.",
			);
		}
	}

	return response.status(202).json({
		message:
			"If an account exists for that email, reset instructions will be sent.",
	});
}

export async function resetPassword(request: Request, response: Response) {
	const { token, password, confirmPassword } = request.body ?? {};
	if (
		typeof token !== "string" ||
		token.length < 20 ||
		!validatePasswordPair(password, confirmPassword)
	) {
		return response.status(400).json({ message: "Invalid reset request" });
	}

	const tokenHash = hashSecret(token);
	const user = await UserModel.findOne({
		passwordResetTokenHash: tokenHash,
		passwordResetExpiresAt: { $gt: new Date() },
		status: "ACTIVE",
	}).select("+passwordResetTokenHash +passwordResetExpiresAt");
	if (!user) {
		return response
			.status(400)
			.json({ message: "Reset link is invalid or expired" });
	}

	const hashedPassword = await bcrypt.hash(password, await bcrypt.genSalt(10));
	const updated = await UserModel.updateOne(
		{
			_id: user._id,
			passwordResetTokenHash: tokenHash,
			passwordResetExpiresAt: { $gt: new Date() },
		},
		{
			$set: {
				password: hashedPassword,
				passwordResetTokenHash: null,
				passwordResetExpiresAt: null,
			},
			$inc: { sessionVersion: 1 },
		},
	);
	if (updated.modifiedCount !== 1) {
		return response
			.status(400)
			.json({ message: "Reset link is invalid or expired" });
	}

	clearSessionCookie(response);
	return response.json({
		message: "Password updated. Sign in with your new password.",
	});
}

async function verifyGoogleCredential(credential: unknown) {
	const clientId = process.env.GOOGLE_CLIENT_ID;
	if (!clientId) throw new Error("Google sign-in is not configured");
	if (
		typeof credential !== "string" ||
		credential.length < 20 ||
		credential.length > 16_384
	) {
		throw new TypeError("Invalid Google credential");
	}

	const ticket = await googleClient.verifyIdToken({
		idToken: credential,
		audience: clientId,
	});
	const payload = ticket.getPayload();
	if (
		!payload?.sub ||
		!payload.email ||
		payload.email_verified !== true ||
		!["accounts.google.com", "https://accounts.google.com"].includes(
			payload.iss || "",
		) ||
		!payload.exp ||
		payload.exp <= Math.floor(Date.now() / 1000)
	) {
		throw new TypeError("Google identity is not verified");
	}
	return payload;
}

export async function googleLogin(request: Request, response: Response) {
	const audience = getAuthAudience(request.body?.audience);
	if (!audience) {
		return response.status(400).json({ message: "Invalid sign-in audience" });
	}
	let identity: Awaited<ReturnType<typeof verifyGoogleCredential>>;
	try {
		identity = await verifyGoogleCredential(request.body?.credential);
	} catch (error) {
		if (
			error instanceof Error &&
			error.message === "Google sign-in is not configured"
		) {
			return response.status(503).json({ message: error.message });
		}
		return response
			.status(401)
			.json({ message: "Google sign-in could not be verified" });
	}

	const email = normalizeEmail(identity.email || "");
	const googleSelect = "+googleId +sessionVersion";
	const [googleUser, emailUser] = await Promise.all([
		UserModel.findOne({ googleId: identity.sub }).select(googleSelect),
		UserModel.findOne({ email }).select(googleSelect),
	]);
	if (
		googleUser &&
		emailUser &&
		googleUser._id.toString() !== emailUser._id.toString()
	) {
		return response.status(409).json({
			message: "This Google identity conflicts with an existing account.",
		});
	}
	const user = googleUser || emailUser;
	if (user && user.googleId !== identity.sub) {
		return response.status(409).json({
			message:
				"An account already uses this email. Sign in and connect Google from account security.",
		});
	}
	if (!user && audience === "admin") {
		return response.status(403).json({
			message: "Google sign-in is available only to invited administrators.",
		});
	}

	let account = user;
	if (!account) {
		try {
			account = await UserModel.create({
				name: identity.name?.trim() || email,
				email,
				googleId: identity.sub,
				profilePicture: verifiedProfilePicture(identity.picture),
				role: Roles.CUSTOMER,
			});
		} catch (error: unknown) {
			if (!isDuplicateKeyError(error)) throw error;

			const [racedGoogleUser, racedEmailUser] = await Promise.all([
				UserModel.findOne({ googleId: identity.sub }).select(googleSelect),
				UserModel.findOne({ email }).select(googleSelect),
			]);
			if (
				racedGoogleUser &&
				racedEmailUser &&
				racedGoogleUser._id.toString() !== racedEmailUser._id.toString()
			) {
				return response.status(409).json({
					message: "This Google identity conflicts with an existing account.",
				});
			}
			account = racedGoogleUser || racedEmailUser;
			if (!account || account.googleId !== identity.sub) {
				return response.status(409).json({
					message:
						"An account already uses this email. Sign in and connect Google from account security.",
				});
			}
		}
	}
	if (!account.profilePicture) {
		account.profilePicture = verifiedProfilePicture(identity.picture);
	}
	if (
		account.status !== "ACTIVE" ||
		(audience === "admin") !==
			adminRoles.includes(account.role as (typeof adminRoles)[number])
	) {
		return response
			.status(403)
			.json({ message: "This account cannot use this sign-in option" });
	}

	account.lastLoginAt = new Date();
	await account.save();
	issueSession(response, account);
	return response.json({ user: publicUser(account) });
}

export async function linkGoogleAccount(
	request: AuthRequest,
	response: Response,
) {
	if (!request.user?.id) {
		return response.status(401).json({ message: "Unauthorized" });
	}
	let identity: Awaited<ReturnType<typeof verifyGoogleCredential>>;
	try {
		identity = await verifyGoogleCredential(request.body?.credential);
	} catch (error) {
		if (
			error instanceof Error &&
			error.message === "Google sign-in is not configured"
		) {
			return response.status(503).json({ message: error.message });
		}
		return response
			.status(401)
			.json({ message: "Google sign-in could not be verified" });
	}

	const user = await UserModel.findById(request.user.id).select("+googleId");
	if (!user || normalizeEmail(identity.email || "") !== user.email) {
		return response.status(403).json({
			message: "Google must verify the email address on this account",
		});
	}
	if (user.googleId && user.googleId !== identity.sub) {
		return response
			.status(409)
			.json({ message: "A different Google account is already linked" });
	}
	const existing = await UserModel.findOne({ googleId: identity.sub });
	if (existing && existing._id.toString() !== user._id.toString()) {
		return response
			.status(409)
			.json({ message: "This Google account is already linked" });
	}
	user.googleId = identity.sub;
	if (!user.profilePicture) {
		user.profilePicture = verifiedProfilePicture(identity.picture);
	}
	try {
		await user.save();
	} catch (error: unknown) {
		if (isDuplicateKeyError(error)) {
			return response
				.status(409)
				.json({ message: "This Google account is already linked" });
		}
		throw error;
	}
	return response.json({ message: "Google account linked" });
}

export async function setupStatus(_request: Request, response: Response) {
	const configured =
		Buffer.byteLength(process.env.INITIAL_ADMIN_SETUP_SECRET || "") >= 32;
	const hasAdministrator = await UserModel.exists({
		role: { $in: adminRoles },
	});
	return response.json({ available: configured && !hasAdministrator });
}

export async function setupInitialAdmin(request: Request, response: Response) {
	const configuredSecret = process.env.INITIAL_ADMIN_SETUP_SECRET;
	const { name, email, password, confirmPassword, setupSecret } =
		request.body ?? {};
	if (
		!configuredSecret ||
		Buffer.byteLength(configuredSecret) < 32 ||
		typeof setupSecret !== "string"
	) {
		return response
			.status(404)
			.json({ message: "Initial setup is unavailable" });
	}
	const suppliedHash = Buffer.from(hashSecret(setupSecret), "hex");
	const expectedHash = Buffer.from(hashSecret(configuredSecret), "hex");
	if (!timingSafeEqual(suppliedHash, expectedHash)) {
		return response
			.status(403)
			.json({ message: "Invalid setup authorization" });
	}
	if (await UserModel.exists({ role: { $in: adminRoles } })) {
		return response
			.status(409)
			.json({ message: "An administrator account already exists" });
	}
	if (
		typeof name !== "string" ||
		name.trim().length < 2 ||
		typeof email !== "string" ||
		!emailPattern.test(email.trim()) ||
		!validatePasswordPair(password, confirmPassword)
	) {
		return response
			.status(400)
			.json({ message: "Invalid administrator details" });
	}

	try {
		const owner = await UserModel.create({
			name: name.trim(),
			email: normalizeEmail(email),
			password,
			role: Roles.OWNER,
		});
		issueSession(response, owner);
		return response.status(201).json({ user: publicUser(owner) });
	} catch (error: unknown) {
		if (
			error &&
			typeof error === "object" &&
			"code" in error &&
			error.code === 11000
		) {
			return response.status(409).json({
				message: "An account or owner with that email already exists",
			});
		}
		throw error;
	}
}

export async function inviteAdministrator(
	request: AuthRequest,
	response: Response,
) {
	const { email, role } = request.body ?? {};
	if (
		typeof email !== "string" ||
		!emailPattern.test(email.trim()) ||
		typeof role !== "string" ||
		!["ADMIN", "RESERVATION_MANAGER"].includes(role)
	) {
		return response.status(400).json({ message: "Invalid invitation details" });
	}
	const normalizedEmail = normalizeEmail(email);
	if (await UserModel.exists({ email: normalizedEmail })) {
		return response.status(409).json({
			message:
				"An account already exists for this email. Use a new administrator email.",
		});
	}
	const adminUrl = getAppUrl("admin");
	if (!adminUrl) {
		return response
			.status(503)
			.json({ message: "Admin application URL is not configured" });
	}

	const token = createOpaqueToken();
	const invitation = await AdminInvitation.create({
		email: normalizedEmail,
		tokenHash: hashSecret(token),
		role,
		invitedBy: request.user?.id,
		expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
	});
	try {
		await sendAdminInvitationEmail(
			normalizedEmail,
			`${adminUrl.replace(/\/+$/, "")}/register?token=${encodeURIComponent(token)}`,
			role,
		);
	} catch {
		await AdminInvitation.deleteOne({ _id: invitation._id });
		console.error(
			"Administrator invitation email delivery failed; check SMTP configuration.",
		);
		return response
			.status(503)
			.json({ message: "Invitation email could not be sent" });
	}

	return response.status(201).json({
		message: "Administrator invitation sent",
		invitation: {
			email: invitation.email,
			role: invitation.role,
			expiresAt: invitation.expiresAt,
		},
	});
}

export async function acceptAdministratorInvitation(
	request: Request,
	response: Response,
) {
	const { token, name, password, confirmPassword } = request.body ?? {};
	if (
		typeof token !== "string" ||
		token.length < 20 ||
		typeof name !== "string" ||
		name.trim().length < 2 ||
		!validatePasswordPair(password, confirmPassword)
	) {
		return response.status(400).json({ message: "Invalid invitation details" });
	}
	const tokenHash = hashSecret(token);
	const invitation = await AdminInvitation.findOne({
		tokenHash,
		expiresAt: { $gt: new Date() },
	}).select("+tokenHash");
	if (!invitation) {
		return response
			.status(400)
			.json({ message: "Invitation is invalid or expired" });
	}
	if (await UserModel.exists({ email: invitation.email })) {
		return response.status(409).json({
			message:
				"An account already exists for this email. Contact the inviting owner.",
		});
	}
	const claimedInvitation = await AdminInvitation.findOneAndDelete({
		_id: invitation._id,
		tokenHash,
		expiresAt: { $gt: new Date() },
	});
	if (!claimedInvitation) {
		return response
			.status(400)
			.json({ message: "Invitation is invalid or expired" });
	}

	try {
		const user = await UserModel.create({
			name: name.trim(),
			email: claimedInvitation.email,
			password,
			role: claimedInvitation.role,
		});
		issueSession(response, user);
		return response.status(201).json({ user: publicUser(user) });
	} catch (error: unknown) {
		if (
			error &&
			typeof error === "object" &&
			"code" in error &&
			error.code === 11000
		) {
			return response
				.status(409)
				.json({ message: "Invitation could not be accepted" });
		}
		throw error;
	}
}

export async function listAdministrators(
	_request: AuthRequest,
	response: Response,
) {
	const administrators = await UserModel.find({
		role: { $in: adminRoles },
	})
		.select("name email role status createdAt lastLoginAt")
		.sort({ createdAt: -1 })
		.lean();
	return response.json(administrators);
}

export async function updateAdministrator(
	request: AuthRequest,
	response: Response,
) {
	const { id } = request.params;
	const { role, status } = request.body ?? {};
	if (typeof id !== "string" || !Types.ObjectId.isValid(id)) {
		return response
			.status(400)
			.json({ message: "Invalid administrator identifier" });
	}
	if (id === request.user?.id) {
		return response
			.status(400)
			.json({ message: "You cannot change your own access" });
	}
	if (
		(role !== undefined &&
			(typeof role !== "string" ||
				!["ADMIN", "RESERVATION_MANAGER"].includes(role))) ||
		(status !== undefined &&
			(typeof status !== "string" ||
				!["ACTIVE", "INACTIVE"].includes(status))) ||
		(role === undefined && status === undefined)
	) {
		return response
			.status(400)
			.json({ message: "Invalid administrator update" });
	}

	const updates: Record<string, unknown> = {};
	if (role !== undefined) updates.role = role;
	if (status !== undefined) updates.status = status;
	if (
		request.user?.role !== Roles.OWNER &&
		(role === Roles.RESERVATION_MANAGER || status === "INACTIVE")
	) {
		const activeAdministrator = await UserModel.exists({
			_id: { $ne: id },
			role: { $in: [Roles.OWNER, Roles.ADMIN] },
			status: "ACTIVE",
		});
		if (!activeAdministrator) {
			return response.status(409).json({
				message: "At least one active owner or administrator must remain",
			});
		}
	}
	const administrator = await UserModel.findOneAndUpdate(
		{
			_id: id,
			role: { $in: [Roles.ADMIN, Roles.RESERVATION_MANAGER] },
		},
		{ $set: updates, $inc: { sessionVersion: 1 } },
		{ new: true, runValidators: true },
	).select("name email role status createdAt lastLoginAt");
	if (!administrator) {
		return response.status(404).json({ message: "Administrator not found" });
	}
	return response.json(administrator);
}
