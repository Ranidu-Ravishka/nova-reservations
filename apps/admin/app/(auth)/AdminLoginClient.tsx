"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";

const schema = z.object({
	email: z.string().email("Enter a valid email"),
	password: z.string().min(8, "Password must be at least 8 characters"),
});

type FormValues = z.infer<typeof schema>;

export default function AdminLoginClient() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const requestedNext = searchParams.get("next");
	const next =
		requestedNext?.startsWith("/") && !requestedNext.startsWith("//")
			? requestedNext
			: "/dashboard";
	const [showPassword, setShowPassword] = useState(false);
	const [error, setError] = useState("");

	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<FormValues>({
		resolver: zodResolver(schema),
		defaultValues: {
			email: "",
			password: "",
		},
	});

	async function onSubmit(values: FormValues) {
		setError("");
		try {
			await api.post("/auth/login", {
				...values,
				audience: "admin",
			});
			toast.success("Welcome back");
			router.push(next);
		} catch (err: unknown) {
			const message = axios.isAxiosError<{ message?: string }>(err)
				? err.response?.data?.message || "Login failed"
				: "Login failed";
			setError(message);
			toast.error(message);
		}
	}

	async function signInWithGoogle(credential: string) {
		setError("");
		try {
			await api.post("/auth/google", { credential, audience: "admin" });
			router.push(next);
		} catch (err: unknown) {
			const message = axios.isAxiosError<{ message?: string }>(err)
				? err.response?.data?.message || "Google sign-in failed"
				: "Google sign-in failed";
			setError(message);
			toast.error(message);
		}
	}

	return (
		<Card className="w-full luxury-panel rounded-2xl border border-border">
			<CardHeader className="space-y-2">
				<CardTitle className="font-display text-2xl">Welcome back</CardTitle>
				<p className="text-sm text-muted-foreground">
					Sign in to manage Nova Reservations operations.
				</p>
			</CardHeader>
			<CardContent>
				{error ? (
					<div
						className="mb-4 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
						role="alert"
					>
						{error}
					</div>
				) : null}
				<form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="email">Email</Label>
						<Input
							id="email"
							type="email"
							autoComplete="email"
							placeholder="you@company.com"
							{...register("email")}
						/>
						{errors.email ? (
							<p className="text-sm text-destructive">{errors.email.message}</p>
						) : null}
					</div>

					<div className="space-y-2">
						<Label htmlFor="password">Password</Label>
						<div className="relative">
							<Input
								id="password"
								type={showPassword ? "text" : "password"}
								autoComplete="current-password"
								placeholder="Enter your password"
								className="pr-12"
								{...register("password")}
							/>
							<button
								type="button"
								className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
						{errors.password ? (
							<p className="text-sm text-destructive">
								{errors.password.message}
							</p>
						) : null}
					</div>
					<div className="flex justify-end">
						<Link
							href="/forgot-password"
							className="text-sm text-primary hover:underline"
						>
							Forgot password?
						</Link>
					</div>

					<Button type="submit" className="w-full h-11" disabled={isSubmitting}>
						{isSubmitting ? (
							<>
								<Loader2 className="mr-2 h-4 w-4 animate-spin" />
								Signing in…
							</>
						) : (
							"Enter Console"
						)}
					</Button>
				</form>
				<div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
					<span className="h-px flex-1 bg-border" />
					<span>OR</span>
					<span className="h-px flex-1 bg-border" />
				</div>
				<GoogleSignInButton
					onCredential={signInWithGoogle}
					onError={(message) => setError(message)}
				/>
				<div className="mt-6 space-y-2 text-center text-sm text-muted-foreground">
					<p>
						Have an invitation?{" "}
						<Link className="text-primary hover:underline" href="/register">
							Accept invitation
						</Link>
					</p>
					<p>
						Setting up the first owner?{" "}
						<Link className="text-primary hover:underline" href="/setup">
							Initial setup
						</Link>
					</p>
				</div>
			</CardContent>
		</Card>
	);
}
