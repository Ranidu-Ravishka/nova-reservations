"use client";

import axios from "axios";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";

export default function InitialAdminSetupPage() {
	const router = useRouter();
	const [available, setAvailable] = useState<boolean | null>(null);
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [setupSecret, setSetupSecret] = useState("");
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		let active = true;
		api
			.get<{ available: boolean }>("/auth/admin/setup-status")
			.then(({ data }) => {
				if (active) setAvailable(data.available);
			})
			.catch(() => {
				if (active) {
					setAvailable(false);
					setError("Could not verify whether initial setup is available.");
				}
			});
		return () => {
			active = false;
		};
	}, []);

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
			await api.post("/auth/admin/setup", {
				name: name.trim(),
				email: email.trim(),
				setupSecret,
				password,
				confirmPassword,
			});
			router.replace("/dashboard");
		} catch (cause: unknown) {
			setError(
				axios.isAxiosError<{ message?: string }>(cause)
					? cause.response?.data?.message || "Initial setup failed."
					: "Initial setup failed.",
			);
		} finally {
			setLoading(false);
		}
	}

	return (
		<Card className="w-full luxury-panel rounded-2xl border border-border">
			<CardHeader>
				<CardTitle className="font-display text-2xl">
					Initial owner setup
				</CardTitle>
				<p className="text-sm text-muted-foreground">
					This one-time setup is available only when authorized by the API
					environment and no administrator exists.
				</p>
			</CardHeader>
			<CardContent>
				{available === null ? (
					<p className="text-sm text-muted-foreground" aria-live="polite">
						Checking setup availability…
					</p>
				) : available ? (
					<form className="space-y-4" onSubmit={submit}>
						{error ? (
							<p className="text-sm text-destructive" role="alert">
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
							<Label htmlFor="email">Owner email</Label>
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
						<div className="space-y-2">
							<Label htmlFor="setupSecret">One-time setup secret</Label>
							<Input
								id="setupSecret"
								type="password"
								autoComplete="off"
								required
								value={setupSecret}
								onChange={(event) => setSetupSecret(event.target.value)}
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
						<Button className="w-full" disabled={loading} type="submit">
							{loading ? (
								<>
									<Loader2 className="h-4 w-4 animate-spin" />
									Creating owner…
								</>
							) : (
								"Create owner account"
							)}
						</Button>
					</form>
				) : (
					<div>
						<p className="text-sm text-muted-foreground" aria-live="polite">
							Initial setup is disabled or has already been completed.
						</p>
						{error ? (
							<p className="mt-2 text-sm text-destructive" role="alert">
								{error}
							</p>
						) : null}
					</div>
				)}
			</CardContent>
		</Card>
	);
}
