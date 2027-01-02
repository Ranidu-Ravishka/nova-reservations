"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { api } from "@/lib/api";

export function useAdminAuth() {
	const router = useRouter();

	useEffect(() => {
		let active = true;
		api.get("/auth/me").catch(() => {
			if (active) router.replace("/");
		});
		return () => {
			active = false;
		};
	}, [router]);
}
