"use client";

import axios from "axios";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";

function ResetPasswordForm() {
	const router = useRouter();
	const token = useSearchParams().get("token") || "";
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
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
			router.replace("/login?passwordReset=1");
		} catch (cause: unknown) {
			setError(
				axios.isAxiosError<{ message?: string }>(cause)
					? cause.response?.data?.message || "Unable to reset your password."
					: "Unable to reset your password.",
			);
		} finally {
			setLoading(false);
		}
	}

	return (
		<AuthShell
			eyebrow="Account recovery"
			title="Choose a new password"
			description="Use a unique password with at least 8 characters."
		>
			{token ? (
				<form className="space-y-5" onSubmit={submit}>
					{error ? (
						<p
							className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
							role="alert"
						>
							{error}
						</p>
					) : null}
					<div className="space-y-2">
						<Label htmlFor="password">New password</Label>
						<div className="relative">
							<Input
								id="password"
								type={showPassword ? "text" : "password"}
								autoComplete="new-password"
								required
								minLength={8}
								value={password}
								onChange={(event) => setPassword(event.target.value)}
								className="h-11 pr-12"
							/>
							<button
								type="button"
								className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
								onClick={() => setShowPassword((visible) => !visible)}
								aria-label={showPassword ? "Hide password" : "Show password"}
							>
								{showPassword ? (
									<EyeOff className="h-4 w-4" aria-hidden="true" />
								) : (
									<Eye className="h-4 w-4" aria-hidden="true" />
								)}
							</button>
						</div>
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
							className="h-11"
						/>
					</div>
					<Button className="h-11 w-full" disabled={loading} type="submit">
						{loading ? (
							<>
								<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
								Updating password…
							</>
						) : (
							"Update password"
						)}
					</Button>
				</form>
			) : (
				<div className="space-y-4">
					<p className="text-sm text-destructive" role="alert">
						This reset link is missing or invalid.
					</p>
					<Link
						href="/forgot-password"
						className="text-sm font-medium text-primary underline-offset-4 hover:underline"
					>
						Request another link
					</Link>
				</div>
			)}
		</AuthShell>
	);
}

export default function ResetPasswordPage() {
	return (
		<Suspense
			fallback={
				<main className="grid min-h-[calc(100dvh-5rem)] place-items-center bg-cream">
					<p className="text-sm text-muted-foreground">Loading secure form…</p>
				</main>
			}
		>
			<ResetPasswordForm />
		</Suspense>
	);
}
