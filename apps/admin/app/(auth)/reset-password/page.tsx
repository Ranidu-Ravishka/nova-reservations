"use client";

import axios from "axios";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";

function ResetAdminPasswordForm() {
	const router = useRouter();
	const token = useSearchParams().get("token") || "";
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	async function submit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError("");
		if (password !== confirmPassword) {
			setError("Your passwords do not match.");
			return;
		}
		if (new TextEncoder().encode(password).length > 72) {
			setError("Password must be 72 bytes or fewer.");
			return;
		}
		setLoading(true);
		try {
			await api.post("/auth/reset-password", {
				token,
				password,
				confirmPassword,
			});
			router.replace("/?passwordReset=1");
		} catch (cause: unknown) {
			setError(
				axios.isAxiosError<{ message?: string }>(cause)
					? cause.response?.data?.message || "Unable to reset password."
					: "Unable to reset password.",
			);
		} finally {
			setLoading(false);
		}
	}

	return (
		<Card className="w-full luxury-panel rounded-2xl border border-border">
			<CardHeader>
				<CardTitle className="font-display text-2xl">
					Choose a new password
				</CardTitle>
				<p className="text-sm text-muted-foreground">
					Use at least 8 characters. The reset link expires after 30 minutes.
				</p>
			</CardHeader>
			<CardContent>
				{token ? (
					<form className="space-y-4" onSubmit={submit}>
						{error ? (
							<p className="text-sm text-destructive" role="alert">
								{error}
							</p>
						) : null}
						<div className="space-y-2">
							<Label htmlFor="password">New password</Label>
							<Input
								id="password"
								type="password"
								autoComplete="new-password"
								required
								minLength={8}
								value={password}
								onChange={(event) => setPassword(event.target.value)}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="confirmPassword">Confirm new password</Label>
							<Input
								id="confirmPassword"
								type="password"
								autoComplete="new-password"
								required
								minLength={8}
								value={confirmPassword}
								onChange={(event) => setConfirmPassword(event.target.value)}
							/>
						</div>
						<Button className="w-full" disabled={loading} type="submit">
							{loading ? "Updating password…" : "Update password"}
						</Button>
					</form>
				) : (
					<p className="text-sm text-destructive" role="alert">
						This reset link is missing or invalid.
					</p>
				)}
			</CardContent>
		</Card>
	);
}

export default function ResetAdminPasswordPage() {
	return (
		<Suspense
			fallback={
				<div className="w-full max-w-md rounded-2xl luxury-panel p-8 text-center text-sm text-muted-foreground">
					Loading secure form…
				</div>
			}
		>
			<ResetAdminPasswordForm />
		</Suspense>
	);
}
