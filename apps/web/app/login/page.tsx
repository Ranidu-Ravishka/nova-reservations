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

function LoginContent() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const redirect = useMemo(() => {
		const raw = searchParams.get("redirect") || "/";
		if (
			!raw.startsWith("/") ||
			raw.startsWith("//") ||
			raw.startsWith("/\\") ||
			raw.startsWith("/login") ||
			raw.startsWith("/register")
		) {
			return "/";
		}
		return raw;
	}, [searchParams]);

	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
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

	async function signIn(credential?: string) {
		setError("");
		setLoading(true);
		try {
			if (credential) {
				await api.post("/auth/google", {
					credential,
					audience: "customer",
				});
			} else {
				await api.post("/auth/login", {
					email: email.trim(),
					password,
					audience: "customer",
				});
			}
			notifyAuthStateChanged();
			router.push(redirect);
		} catch (cause: unknown) {
			setError(getMessage(cause, "Sign-in failed. Please try again."));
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
			eyebrow="Your Nova account"
			title="Welcome back"
			description="Sign in to manage your stays and pick up where your travels left off."
		>
			<form
				className="space-y-5"
				onSubmit={(event) => {
					event.preventDefault();
					void signIn();
				}}
			>
				{error ? (
					<div
						className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
						role="alert"
					>
						{error}
					</div>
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
						placeholder="you@example.com"
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						className="h-11"
					/>
				</div>
				<div className="space-y-2">
					<div className="flex items-center justify-between">
						<Label htmlFor="password">Password</Label>
						<Link
							href="/forgot-password"
							className="text-xs font-medium text-primary underline-offset-4 hover:underline"
						>
							Forgot password?
						</Link>
					</div>
					<div className="relative">
						<Input
							id="password"
							type={showPassword ? "text" : "password"}
							autoComplete="current-password"
							required
							placeholder="Your password"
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
				<Button type="submit" className="h-11 w-full" disabled={loading}>
					{loading ? (
						<>
							<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
							Signing in…
						</>
					) : (
						"Sign in"
					)}
				</Button>
			</form>

			<div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
				<span className="h-px flex-1 bg-border" />
				<span>OR</span>
				<span className="h-px flex-1 bg-border" />
			</div>
			<GoogleSignInButton
				onCredential={(credential) => signIn(credential)}
				onError={setError}
			/>
			<p className="mt-6 text-center text-sm text-muted-foreground">
				New to Nova?{" "}
				<Link
					href={`/register?redirect=${encodeURIComponent(redirect)}`}
					className="font-medium text-primary underline-offset-4 hover:underline"
				>
					Create an account
				</Link>
			</p>
			<p className="mt-3 text-center text-xs text-muted-foreground">
				Need assistance?{" "}
				<Link href="/contact" className="underline underline-offset-4">
					Contact our team
				</Link>
			</p>
		</AuthShell>
	);
}

export default function LoginPage() {
	return (
		<Suspense
			fallback={
				<main className="grid min-h-[calc(100dvh-5rem)] place-items-center bg-cream">
					<p className="text-sm text-muted-foreground">Loading sign in…</p>
				</main>
			}
		>
			<LoginContent />
		</Suspense>
	);
}
