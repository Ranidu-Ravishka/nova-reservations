"use client";

import axios from "axios";
import { Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";

function AcceptInvitationForm() {
	const router = useRouter();
	const token = useSearchParams().get("token") || "";
	const [name, setName] = useState("");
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
			await api.post("/auth/admin/invitations/accept", {
				token,
				name: name.trim(),
				password,
				confirmPassword,
			});
			router.replace("/dashboard");
		} catch (cause: unknown) {
			setError(
				axios.isAxiosError<{ message?: string }>(cause)
					? cause.response?.data?.message || "Invitation could not be accepted."
					: "Invitation could not be accepted.",
			);
		} finally {
			setLoading(false);
		}
	}

	return (
		<Card className="w-full luxury-panel rounded-2xl border border-border">
			<CardHeader>
				<CardTitle className="font-display text-2xl">
					Accept administrator invitation
				</CardTitle>
				<p className="text-sm text-muted-foreground">
					Create your account to access the Nova operations console.
				</p>
			</CardHeader>
			<CardContent>
				{token ? (
					<form className="space-y-4" onSubmit={submit}>
						{error ? (
							<p
								className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-sm text-destructive"
								role="alert"
							>
								{error}
							</p>
						) : null}
						<div className="space-y-2">
							<Label htmlFor="name">Full name</Label>
							<Input
								id="name"
								autoComplete="name"
								required
								minLength={2}
								maxLength={100}
								value={name}
								onChange={(event) => setName(event.target.value)}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="password">Password</Label>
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
							<Label htmlFor="confirmPassword">Confirm password</Label>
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
						<Button className="h-11 w-full" disabled={loading} type="submit">
							{loading ? (
								<>
									<Loader2 className="h-4 w-4 animate-spin" />
									Creating account…
								</>
							) : (
								"Accept invitation"
							)}
						</Button>
					</form>
				) : (
					<p className="text-sm text-destructive" role="alert">
						This invitation link is missing or invalid.
					</p>
				)}
			</CardContent>
		</Card>
	);
}

export default function AcceptInvitationPage() {
	return (
		<Suspense
			fallback={
				<div className="w-full max-w-md rounded-2xl luxury-panel p-8 text-center text-sm text-muted-foreground">
					Loading invitation…
				</div>
			}
		>
			<AcceptInvitationForm />
		</Suspense>
	);
}
