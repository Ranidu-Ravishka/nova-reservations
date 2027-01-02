"use client";

import axios from "axios";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";

export default function AdminForgotPasswordPage() {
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
		<Card className="w-full luxury-panel rounded-2xl border border-border">
			<CardHeader>
				<CardTitle className="font-display text-2xl">Reset password</CardTitle>
				<p className="text-sm text-muted-foreground">
					If an administrator account matches, we’ll send a secure recovery
					link.
				</p>
			</CardHeader>
			<CardContent>
				<form className="space-y-4" onSubmit={submit}>
					{message ? (
						<p className="text-sm text-primary" aria-live="polite">
							{message}
						</p>
					) : null}
					{error ? (
						<p className="text-sm text-destructive" role="alert">
							{error}
						</p>
					) : null}
					<div className="space-y-2">
						<Label htmlFor="email">Administrator email</Label>
						<Input
							id="email"
							type="email"
							autoComplete="email"
							required
							maxLength={254}
							value={email}
							onChange={(event) => setEmail(event.target.value)}
						/>
					</div>
					<Button className="w-full" disabled={loading} type="submit">
						{loading ? "Sending request…" : "Send recovery instructions"}
					</Button>
				</form>
			</CardContent>
		</Card>
	);
}
