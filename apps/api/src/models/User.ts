import bcrypt from "bcryptjs";
import {
	type HydratedDocument,
	type InferSchemaType,
	type Model,
	model,
	Schema,
} from "mongoose";

type UserRole =
	| "OWNER"
	| "ADMIN"
	| "RESERVATION_MANAGER"
	| "STAFF"
	| "CUSTOMER"
	| "USER";

type UserBase = {
	name: string;
	email: string;
	password?: string;
	role: UserRole;
	status: "ACTIVE" | "INACTIVE";
	sessionVersion: number;
	googleId?: string;
	profilePicture?: string;
	lastLoginAt?: Date;
	passwordResetTokenHash?: string;
	passwordResetExpiresAt?: Date;
};

type UserMethods = {
	comparePassword(candidate: string): Promise<boolean>;
};

type UserModelType = Model<UserBase, Record<string, never>, UserMethods>;

/* ---------- USER SCHEMA ---------- */
const userSchema = new Schema<UserBase, UserModelType, UserMethods>(
	{
		name: {
			type: String,
			required: true,
		},

		email: {
			type: String,
			required: true,
			unique: true,
			lowercase: true,
		},

		password: {
			type: String,
			required: false,
			select: false,
		},

		role: {
			type: String,
			enum: [
				"OWNER",
				"ADMIN",
				"RESERVATION_MANAGER",
				"STAFF",
				"CUSTOMER",
				"USER",
			],
			default: "CUSTOMER",
		},
		status: {
			type: String,
			enum: ["ACTIVE", "INACTIVE"],
			default: "ACTIVE",
		},
		sessionVersion: {
			type: Number,
			default: 0,
			select: false,
		},
		googleId: {
			type: String,
			unique: true,
			sparse: true,
			select: false,
		},
		profilePicture: {
			type: String,
			trim: true,
		},
		lastLoginAt: Date,
		passwordResetTokenHash: {
			type: String,
			select: false,
		},
		passwordResetExpiresAt: {
			type: Date,
			select: false,
		},
	},
	{ timestamps: true },
);

userSchema.index(
	{ role: 1 },
	{
		unique: true,
		partialFilterExpression: { role: "OWNER" },
		name: "single_owner_account",
	},
);

/* ---------- TYPES ---------- */
export type UserSchemaType = InferSchemaType<typeof userSchema>;

/* ---------- PASSWORD HASHING ---------- */
userSchema.pre(
	"save",
	async function (this: HydratedDocument<UserSchemaType, UserMethods>) {
		if (!this.password || !this.isModified("password")) return;

		const salt = await bcrypt.genSalt(10);
		this.password = await bcrypt.hash(this.password, salt);
	},
);

/* ---------- PASSWORD COMPARISON ---------- */
userSchema.methods.comparePassword = async function (
	this: HydratedDocument<UserSchemaType, UserMethods>,
	candidate: string,
): Promise<boolean> {
	if (!this.password) return false;
	return bcrypt.compare(candidate, this.password);
};

/* ---------- MODEL ---------- */
export const UserModel = model<UserBase, UserModelType>("User", userSchema);

/* Optional default export (only if you really need it) */
export default UserModel;
