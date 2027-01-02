import { model, Schema, Types } from "mongoose";

const adminInvitationSchema = new Schema(
	{
		email: {
			type: String,
			required: true,
			lowercase: true,
			trim: true,
		},
		tokenHash: {
			type: String,
			required: true,
			unique: true,
			select: false,
		},
		role: {
			type: String,
			enum: ["ADMIN", "RESERVATION_MANAGER"],
			required: true,
		},
		invitedBy: {
			type: Types.ObjectId,
			ref: "User",
			required: true,
		},
		expiresAt: {
			type: Date,
			required: true,
		},
	},
	{ timestamps: true },
);

adminInvitationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AdminInvitation = model("AdminInvitation", adminInvitationSchema);
