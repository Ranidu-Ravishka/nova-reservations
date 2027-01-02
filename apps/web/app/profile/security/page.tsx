"use client";

import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

type Account = {
	name: string;
	email: string;
	googleLinked: boolean;
};

export default function AccountSecurityPage() {
	const router = useRouter();
	const [account, setAccount] = useState<Account | null>(null);
	const [message, setMessage] = useState("");
	const [error, setError] = useState("");

	useEffect(() => {
		let active = true;
		api
			.get<{ user: Account }>("/auth/me")
			.then(({ data }) => {
				if (active) setAccount(data.user);
			})
			.catch(() => {
				if (active) router.replace("/login");
			});
		return () => {
			active = false;
		};
	}, [router]);

	async function linkGoogle(credential: string) {
		setError("");
		setMessage("");
		try {
			await api.post("/auth/google/link", { credential });
			setAccount((current) =>
				current ? { ...current, googleLinked: true } : current,
			);
			setMessage("Google account linked securely.");
		} catch (cause: unknown) {
			setError(
				axios.isAxiosError<{ message?: string }>(cause)
					? cause.response?.data?.message ||
							"Google account could not be linked."
					: "Google account could not be linked.",
			);
		}
	}

	if (!account) {
		return (
			<main className="min-h-[60vh] bg-cream px-5 py-16">
				<p
					className="mx-auto max-w-2xl text-sm text-muted-foreground"
					aria-live="polite"
				>
					Loading account security…
				</p>
			</main>
		);
	}

	return (
		<main className="min-h-[60vh] bg-cream px-5 py-16">
			<section className="mx-auto max-w-2xl rounded-2xl border border-border bg-white p-6 shadow-sm sm:p-8">
				<p className="text-xs uppercase tracking-[0.2em] text-primary">
					Account security
				</p>
				<h1 className="mt-3 font-serif text-3xl text-charcoal">
					Sign-in methods
				</h1>
				<p className="mt-2 text-sm text-muted-foreground">
					Manage how you securely access your Nova account.
				</p>
				<div className="mt-8 flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
					<div>
						<p className="text-sm font-medium">{account.email}</p>
						<p className="mt-1 text-xs text-muted-foreground">
							{account.googleLinked
								? "Google is connected to this account."
								: "Google is not connected."}
						</p>
					</div>
					{account.googleLinked ? (
						<Button variant="outline" disabled>
							Google connected
						</Button>
					) : (
						<GoogleSignInButton onCredential={linkGoogle} onError={setError} />
					)}
				</div>
				{message ? (
					<p className="mt-4 text-sm text-primary" aria-live="polite">
						{message}
					</p>
				) : null}
				{error ? (
					<p className="mt-4 text-sm text-destructive" role="alert">
						{error}
					</p>
				) : null}
				<Link
					href="/profile/reservations"
					className="mt-6 inline-flex text-sm font-medium text-primary underline-offset-4 hover:underline"
				>
					Return to my reservations
				</Link>
			</section>
		</main>
	);
}
