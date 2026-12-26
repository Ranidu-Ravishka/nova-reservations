"use client";

import {
	Bed,
	Building2,
	CalendarDays,
	CircleDollarSign,
	Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import EmptyState, { RetryButton } from "@/components/admin/EmptyState";
import PageContainer from "@/components/admin/PageContainer";
import PageHeader from "@/components/admin/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { api } from "@/lib/api";
import { getErrorMessage } from "@/lib/errors";

interface DashboardMetrics {
	totalHotels: number;
	availableRooms: number;
	activeReservations: number;
	monthlyRevenue: number;
	stats: {
		users: number;
		rooms: number;
		reservations: number;
	};
}

interface Reservation {
	_id: string;
	status: "PENDING" | "CONFIRMED" | "CANCELLED";
	paymentStatus: "UNPAID" | "PAID" | "REFUNDED";
	checkIn: string;
	checkOut: string;
	totalPrice: number;
	userId?: { name?: string };
	hotelName?: string;
	roomName?: string;
}

const formatDate = (value: string) => {
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
};

const shortcuts = [
	{ href: "/reservations", label: "Review reservations", icon: CalendarDays },
	{ href: "/hotels", label: "Manage properties", icon: Building2 },
	{ href: "/rooms", label: "Update room inventory", icon: Bed },
	{ href: "/users", label: "View customers and staff", icon: Users },
];

export default function Dashboard() {
	const [stats, setStats] = useState<DashboardMetrics | null>(null);
	const [reservations, setReservations] = useState<Reservation[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const loadDashboard = useCallback(async () => {
		setLoading(true);
		setError(null);
		try {
			const [dashboardResponse, reservationsResponse] = await Promise.all([
				api.get<DashboardMetrics>("/admin/dashboard"),
				api.get<Reservation[]>("/reservations"),
			]);
			setStats(dashboardResponse.data);
			setReservations(reservationsResponse.data);
		} catch (cause: unknown) {
			setError(getErrorMessage(cause, "Failed to load dashboard"));
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void loadDashboard();
	}, [loadDashboard]);

	const metrics = stats
		? [
				{
					title: "Properties",
					value: stats.totalHotels.toLocaleString(),
					icon: Building2,
				},
				{
					title: "Rooms available today",
					value: stats.availableRooms.toLocaleString(),
					icon: Bed,
				},
				{
					title: "Active reservations",
					value: stats.activeReservations.toLocaleString(),
					icon: CalendarDays,
				},
				{
					title: "Paid revenue this month",
					value: `$${stats.monthlyRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
					icon: CircleDollarSign,
				},
			]
		: [];

	return (
		<PageContainer>
			<PageHeader
				title="Operations overview"
				description="A current view of your properties, room availability, reservations, and verified payments."
				actions={
					<Button
						variant="outline"
						onClick={() => void loadDashboard()}
						disabled={loading}
					>
						Refresh
					</Button>
				}
			/>

			{error ? (
				<EmptyState
					title="Couldn’t load dashboard"
					description={error}
					action={<RetryButton onClick={() => void loadDashboard()} />}
				/>
			) : null}

			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				{loading
					? ["metric-1", "metric-2", "metric-3", "metric-4"].map((key) => (
							<Card key={key} className="luxury-card">
								<CardContent className="space-y-4 p-5">
									<Skeleton className="h-10 w-10 rounded-xl" />
									<Skeleton className="h-4 w-28" />
									<Skeleton className="h-8 w-32" />
								</CardContent>
							</Card>
						))
					: metrics.map(({ title, value, icon: Icon }) => (
							<Card key={title} className="luxury-card">
								<CardContent className="p-5">
									<div className="flex items-center justify-between">
										<span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
											<Icon aria-hidden="true" className="h-5 w-5" />
										</span>
										<span className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
											Current
										</span>
									</div>
									<p className="mt-5 text-sm text-muted-foreground">{title}</p>
									<p className="mt-1 text-3xl font-semibold tabular-nums text-foreground">
										{value}
									</p>
								</CardContent>
							</Card>
						))}
			</div>

			{stats ? (
				<div className="grid gap-3 sm:grid-cols-3">
					<Summary label="Customers & team" value={stats.stats.users} />
					<Summary label="Room types" value={stats.stats.rooms} />
					<Summary label="All reservations" value={stats.stats.reservations} />
				</div>
			) : null}

			<div className="grid gap-6 xl:grid-cols-[1.6fr_0.8fr]">
				<Card className="luxury-panel min-w-0 overflow-hidden">
					<div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
						<div>
							<h2 className="font-semibold text-foreground">
								Recent reservations
							</h2>
							<p className="mt-1 text-sm text-muted-foreground">
								Latest guest bookings from the reservation system.
							</p>
						</div>
						<Button asChild variant="outline" size="sm">
							<Link href="/reservations">View all</Link>
						</Button>
					</div>
					{loading ? (
						<div className="space-y-3 p-5">
							<Skeleton className="h-10 w-full" />
							<Skeleton className="h-10 w-full" />
							<Skeleton className="h-10 w-full" />
						</div>
					) : reservations.length === 0 ? (
						<p className="p-6 text-sm text-muted-foreground">
							No reservations have been recorded yet.
						</p>
					) : (
						<div className="overflow-x-auto">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Guest</TableHead>
										<TableHead>Stay</TableHead>
										<TableHead>Dates</TableHead>
										<TableHead>Status</TableHead>
										<TableHead className="text-right">Total</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{reservations.slice(0, 5).map((reservation) => (
										<TableRow key={reservation._id}>
											<TableCell className="font-medium">
												{reservation.userId?.name || "Guest"}
											</TableCell>
											<TableCell>
												<div>{reservation.hotelName || "—"}</div>
												<div className="text-xs text-muted-foreground">
													{reservation.roomName || "—"}
												</div>
											</TableCell>
											<TableCell className="whitespace-nowrap">
												{formatDate(reservation.checkIn)} –{" "}
												{formatDate(reservation.checkOut)}
											</TableCell>
											<TableCell>
												<Badge
													variant={
														reservation.status === "CONFIRMED"
															? "default"
															: reservation.status === "CANCELLED"
																? "destructive"
																: "secondary"
													}
												>
													{reservation.status}
												</Badge>
											</TableCell>
											<TableCell className="text-right tabular-nums">
												${reservation.totalPrice.toFixed(2)}
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					)}
				</Card>

				<Card className="luxury-panel">
					<CardContent className="p-5">
						<h2 className="font-semibold text-foreground">Go to</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							Shortcuts to day-to-day property operations.
						</p>
						<nav aria-label="Dashboard shortcuts" className="mt-4 grid gap-2">
							{shortcuts.map(({ href, label, icon: Icon }) => (
								<Link
									key={href}
									href={href}
									className="flex min-h-12 items-center gap-3 rounded-xl border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/30 hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
								>
									<Icon aria-hidden="true" className="h-4 w-4 text-primary" />
									{label}
								</Link>
							))}
						</nav>
					</CardContent>
				</Card>
			</div>
		</PageContainer>
	);
}

function Summary({ label, value }: { label: string; value: number }) {
	return (
		<div className="rounded-2xl border border-border bg-white px-5 py-4">
			<p className="text-sm text-muted-foreground">{label}</p>
			<p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
				{value.toLocaleString()}
			</p>
		</div>
	);
}
