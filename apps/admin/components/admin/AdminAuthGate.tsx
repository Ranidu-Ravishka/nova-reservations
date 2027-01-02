"use client";

import { Loader2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function AdminAuthGate({
	children,
}: {
	children: React.ReactNode;
}) {
	const router = useRouter();
	const pathname = usePathname();
	const [ready, setReady] = useState(false);

	useEffect(() => {
		let active = true;
		api
			.get<{ user: { role: string } }>("/auth/me")
			.then(({ data }) => {
				if (
					!["OWNER", "ADMIN", "RESERVATION_MANAGER"].includes(data.user.role)
				) {
					throw new Error(
						"This account is not authorized for the admin console",
					);
				}
				if (active) setReady(true);
			})
			.catch(() => {
				if (active) {
					const next = pathname
						? `/?next=${encodeURIComponent(pathname)}`
						: "/";
					router.replace(next);
				}
			});
		return () => {
			active = false;
		};
	}, [router, pathname]);

	if (!ready) {
		return (
			<div className="min-h-[60vh] w-full grid place-items-center text-muted-foreground">
				<div className="flex items-center gap-2">
					<Loader2 className="h-4 w-4 animate-spin" />
					<span className="text-sm">Checking session…</span>
				</div>
			</div>
		);
	}

	return <>{children}</>;
}
