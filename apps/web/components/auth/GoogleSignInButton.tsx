"use client";

import Script from "next/script";
import { useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

declare global {
	interface Window {
		google?: {
			accounts: {
				id: {
					initialize: (options: {
						client_id: string;
						callback: (response: { credential: string }) => void;
					}) => void;
					renderButton: (
						element: HTMLElement,
						options: {
							theme: "outline";
							size: "large";
							text: "continue_with";
							width: number;
						},
					) => void;
				};
			};
		};
	}
}

type GoogleSignInButtonProps = {
	onCredential: (credential: string) => void | Promise<void>;
	onError: (message: string) => void;
};

export function GoogleSignInButton({
	onCredential,
	onError,
}: GoogleSignInButtonProps) {
	const buttonRef = useRef<HTMLDivElement>(null);
	const processingRef = useRef(false);
	const [processing, setProcessing] = useState(false);
	const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

	const handleCredential = useCallback(
		({ credential }: { credential: string }) => {
			if (processingRef.current) return;
			if (!credential) {
				onError("Google did not return a sign-in credential.");
				return;
			}

			processingRef.current = true;
			setProcessing(true);
			void Promise.resolve()
				.then(() => onCredential(credential))
				.catch(() => onError("Google sign-in could not be completed."))
				.finally(() => {
					processingRef.current = false;
					setProcessing(false);
				});
		},
		[onCredential, onError],
	);

	const initialize = useCallback(() => {
		if (!clientId || !window.google || !buttonRef.current) return;
		window.google.accounts.id.initialize({
			client_id: clientId,
			callback: handleCredential,
		});
		window.google.accounts.id.renderButton(buttonRef.current, {
			theme: "outline",
			size: "large",
			text: "continue_with",
			width: Math.min(buttonRef.current.clientWidth || 360, 420),
		});
	}, [clientId, handleCredential]);

	return (
		<div className="w-full" aria-busy={processing}>
			{clientId ? (
				<>
					<Script
						src="https://accounts.google.com/gsi/client"
						strategy="afterInteractive"
						onReady={initialize}
						onError={() => onError("Google sign-in could not be loaded.")}
					/>
					<div
						ref={buttonRef}
						aria-disabled={processing}
						inert={processing}
						className={`flex min-h-10 justify-center ${
							processing ? "pointer-events-none opacity-60" : ""
						}`}
					/>
					{processing ? (
						<p className="mt-2 text-center text-xs text-muted-foreground" role="status">
							Completing Google sign-in…
						</p>
					) : null}
				</>
			) : (
				<Button
					type="button"
					variant="outline"
					className="h-11 w-full"
					disabled={processing}
					onClick={() => onError("Google sign-in is not configured.")}
				>
					Continue with Google
				</Button>
			)}
		</div>
	);
}
