"use client";

import axios from "axios";
import { useEffect, useState } from "react";
import PageContainer from "@/components/admin/PageContainer";
import PageHeader from "@/components/admin/PageHeader";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api";

type Account = {
	name: string;
	email: string;
	role: string;
	googleLinked: boolean;
};

export default function AccountSecuritySettingsPage() {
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
				if (active) setError("Could not load account security details.");
			});
		return () => {
			active = false;
		};
	}, []);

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

	return (
		<PageContainer>
			<PageHeader
				title="Account security"
				description="Manage your administrator sign-in methods."
			/>
			<Card className="luxury-card max-w-2xl">
				<CardContent className="p-6">
					{account ? (
						<>
							<p className="text-sm font-medium">{account.name}</p>
							<p className="mt-1 text-sm text-muted-foreground">
								{account.email} · {account.role.replace(/_/g, " ")}
							</p>
							<div className="mt-6 border-t border-border pt-5">
								<p className="text-sm font-medium">Google sign-in</p>
								<p className="mt-1 text-sm text-muted-foreground">
									{account.googleLinked
										? "Google is connected to this account."
										: "Connect the Google account with this verified email address."}
								</p>
								<div className="mt-4 max-w-sm">
									{account.googleLinked ? (
										<Button variant="outline" disabled>
											Google connected
										</Button>
									) : (
										<GoogleSignInButton
											onCredential={linkGoogle}
											onError={setError}
										/>
									)}
								</div>
							</div>
						</>
					) : (
						<p className="text-sm text-muted-foreground" aria-live="polite">
							Loading account security…
						</p>
					)}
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
				</CardContent>
			</Card>
		</PageContainer>
	);
}
