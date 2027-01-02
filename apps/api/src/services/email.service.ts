import nodemailer from "nodemailer";

type Message = {
	to: string;
	subject: string;
	text: string;
};

function getTransport() {
	const host = process.env.SMTP_HOST;
	const port = Number(process.env.SMTP_PORT);
	const user = process.env.SMTP_USER;
	const pass = process.env.SMTP_PASSWORD;
	const from = process.env.EMAIL_FROM;

	if (!host || !port || !user || !pass || !from) {
		throw new Error("SMTP email configuration is incomplete");
	}

	return {
		from,
		transport: nodemailer.createTransport({
			host,
			port,
			secure: process.env.SMTP_SECURE === "true" || port === 465,
			auth: { user, pass },
		}),
	};
}

async function send(message: Message): Promise<void> {
	const { from, transport } = getTransport();
	await transport.sendMail({ from, ...message });
}

export async function sendPasswordResetEmail(
	to: string,
	resetUrl: string,
): Promise<void> {
	await send({
		to,
		subject: "Reset your Nova Reservations password",
		text: `A password reset was requested for your Nova Reservations account. Use this single-use link within 30 minutes:\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
	});
}

export async function sendAdminInvitationEmail(
	to: string,
	invitationUrl: string,
	role: string,
): Promise<void> {
	await send({
		to,
		subject: "Nova Reservations administrator invitation",
		text: `You have been invited to join Nova Reservations as ${role}. Accept the invitation within 48 hours:\n\n${invitationUrl}\n\nIf you were not expecting this invitation, you can ignore this email.`,
	});
}
