"use client";

import axios from "axios";
import { useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";

export default function ForgotPasswordPage() {
	const [email, setEmail] = useState("");
	const [message, setMessage] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	async function submit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError("");
		setMessage("");
		setLoading(true);
		try {
			const { data } = await api.post<{ message: string }>(
				"/auth/forgot-password",
				{ email: email.trim() },
			);
			setMessage(data.message);
		} catch (cause: unknown) {
			setError(
				axios.isAxiosError<{ message?: string }>(cause)
					? cause.response?.data?.message || "Unable to submit the request."
					: "Unable to submit the request.",
			);
		} finally {
			setLoading(false);
		}
	}

	return (
		<AuthShell
			eyebrow="Account recovery"
			title="Reset your password"
			description="Enter the email address associated with your Nova account. We’ll send recovery instructions if an account matches."
		>
			<form className="space-y-5" onSubmit={submit}>
				{message ? (
					<p
						className="rounded-lg border border-primary/20 bg-primary/5 px-3 py-2.5 text-sm text-primary"
						aria-live="polite"
					>
						{message}
					</p>
				) : null}
				{error ? (
					<p
						className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
						role="alert"
					>
						{error}
					</p>
				) : null}
				<div className="space-y-2">
					<Label htmlFor="email">Email address</Label>
					<Input
						id="email"
						type="email"
						autoComplete="email"
						inputMode="email"
						required
						maxLength={254}
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						className="h-11"
					/>
				</div>
				<Button className="h-11 w-full" disabled={loading} type="submit">
					{loading ? "Sending request…" : "Send recovery instructions"}
				</Button>
			</form>
		</AuthShell>
	);
}
