"use client";

import axios from "axios";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, notifyAuthStateChanged } from "@/lib/api";

function getMessage(error: unknown, fallback: string): string {
	return axios.isAxiosError<{ message?: string }>(error)
		? error.response?.data?.message || fallback
		: fallback;
}

function RegisterContent() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const redirect = useMemo(() => {
		const raw = searchParams.get("redirect") || "/";
		return raw.startsWith("/") &&
			!raw.startsWith("//") &&
			!raw.startsWith("/\\") &&
			!raw.startsWith("/login") &&
			!raw.startsWith("/register")
			? raw
			: "/";
	}, [searchParams]);

	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirmation, setShowConfirmation] = useState(false);
	const [loading, setLoading] = useState(false);
	const [checkingSession, setCheckingSession] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
		let active = true;
		api
			.get("/auth/me")
			.then(() => {
				if (active) router.replace(redirect);
			})
			.catch(() => {
				if (active) setCheckingSession(false);
			});
		return () => {
			active = false;
		};
	}, [redirect, router]);

	const passwordStrength = useMemo(() => {
		if (!password) return { label: "Use at least 8 characters", width: "w-0" };
		const criteria = [
			password.length >= 12,
			/[a-z]/.test(password) && /[A-Z]/.test(password),
			/\d/.test(password),
			/[^\w\s]/.test(password),
		].filter(Boolean).length;
		if (password.length >= 12 && criteria >= 3) {
			return { label: "Strong password", width: "w-full" };
		}
		if (password.length >= 8 && criteria >= 2) {
			return { label: "Good password", width: "w-2/3" };
		}
		return { label: "Could be stronger", width: "w-1/3" };
	}, [password]);

	async function submit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError("");
		if (name.trim().length < 2) {
			setError("Enter your full name.");
			return;
		}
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
			await api.post("/auth/register", {
				name: name.trim(),
				email: email.trim(),
				password,
				confirmPassword,
			});
			notifyAuthStateChanged();
			router.push(redirect);
		} catch (cause: unknown) {
			setError(getMessage(cause, "Registration failed. Please try again."));
		} finally {
			setLoading(false);
		}
	}

	async function signUpWithGoogle(credential: string) {
		setLoading(true);
		setError("");
		try {
			await api.post("/auth/google", {
				credential,
				audience: "customer",
			});
			notifyAuthStateChanged();
			router.push(redirect);
		} catch (cause: unknown) {
			setError(getMessage(cause, "Google sign-up failed. Please try again."));
		} finally {
			setLoading(false);
		}
	}

	if (checkingSession) {
		return (
			<main className="grid min-h-[calc(100dvh-5rem)] place-items-center bg-cream">
				<p className="text-sm text-muted-foreground" aria-live="polite">
					Checking your session…
				</p>
			</main>
		);
	}

	return (
		<AuthShell
			eyebrow="Start your next journey"
			title="Create your account"
			description="Save your plans, manage reservations, and enjoy a more personal stay."
		>
			<form className="space-y-4" onSubmit={submit}>
				{error ? (
					<div
						className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
						role="alert"
					>
						{error}
					</div>
				) : null}
				<div className="space-y-2">
					<Label htmlFor="name">Full name</Label>
					<Input
						id="name"
						autoComplete="name"
						required
						minLength={2}
						maxLength={100}
						placeholder="Your name"
						value={name}
						onChange={(event) => setName(event.target.value)}
						className="h-11"
					/>
				</div>
				<div className="space-y-2">
					<Label htmlFor="email">Email address</Label>
					<Input
						id="email"
						type="email"
						autoComplete="email"
						inputMode="email"
						required
						maxLength={254}
						placeholder="you@example.com"
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						className="h-11"
					/>
				</div>
				<div className="space-y-2">
					<Label htmlFor="password">Password</Label>
					<div className="relative">
						<Input
							id="password"
							type={showPassword ? "text" : "password"}
							autoComplete="new-password"
							required
							minLength={8}
							placeholder="At least 8 characters"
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
					<div className="h-1 overflow-hidden rounded-full bg-muted">
						<div
							className={`h-full transition-[width] ${
								passwordStrength.width === "w-full"
									? "bg-emerald-600"
									: passwordStrength.width === "w-2/3"
										? "bg-amber-500"
										: "bg-destructive"
							} ${passwordStrength.width}`}
						/>
					</div>
					<p className="text-xs text-muted-foreground" aria-live="polite">
						{passwordStrength.label}
					</p>
				</div>
				<div className="space-y-2">
					<Label htmlFor="confirmPassword">Confirm password</Label>
					<div className="relative">
						<Input
							id="confirmPassword"
							type={showConfirmation ? "text" : "password"}
							autoComplete="new-password"
							required
							placeholder="Enter your password again"
							value={confirmPassword}
							onChange={(event) => setConfirmPassword(event.target.value)}
							className="h-11 pr-12"
						/>
						<button
							type="button"
							className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
							onClick={() => setShowConfirmation((visible) => !visible)}
							aria-label={
								showConfirmation ? "Hide confirmation" : "Show confirmation"
							}
						>
							{showConfirmation ? (
								<EyeOff className="h-4 w-4" aria-hidden="true" />
							) : (
								<Eye className="h-4 w-4" aria-hidden="true" />
							)}
						</button>
					</div>
				</div>
				<Button type="submit" className="h-11 w-full" disabled={loading}>
					{loading ? (
						<>
							<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
							Creating account…
						</>
					) : (
						"Create account"
					)}
				</Button>
			</form>
			<div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
				<span className="h-px flex-1 bg-border" />
				<span>OR</span>
				<span className="h-px flex-1 bg-border" />
			</div>
			<GoogleSignInButton onCredential={signUpWithGoogle} onError={setError} />
			<p className="mt-6 text-center text-sm text-muted-foreground">
				Already have an account?{" "}
				<Link
					href={`/login?redirect=${encodeURIComponent(redirect)}`}
					className="font-medium text-primary underline-offset-4 hover:underline"
				>
					Sign in
				</Link>
			</p>
		</AuthShell>
	);
}

export default function RegisterPage() {
	return (
		<Suspense
			fallback={
				<main className="grid min-h-[calc(100dvh-5rem)] place-items-center bg-cream">
					<p className="text-sm text-muted-foreground">Loading registration…</p>
				</main>
			}
		>
			<RegisterContent />
		</Suspense>
	);
}
