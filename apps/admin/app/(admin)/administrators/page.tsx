"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import EmptyState, { RetryButton } from "@/components/admin/EmptyState";
import PageContainer from "@/components/admin/PageContainer";
import PageHeader from "@/components/admin/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

type AdministratorRole = "OWNER" | "ADMIN" | "RESERVATION_MANAGER";
type Administrator = {
	_id: string;
	name: string;
	email: string;
	role: AdministratorRole;
	status: "ACTIVE" | "INACTIVE";
	createdAt: string;
	lastLoginAt?: string;
};

export default function AdministratorsPage() {
	const [administrators, setAdministrators] = useState<Administrator[]>([]);
	const [currentUserId, setCurrentUserId] = useState("");
	const [email, setEmail] = useState("");
	const [inviteRole, setInviteRole] =
		useState<Exclude<AdministratorRole, "OWNER">>("ADMIN");
	const [search, setSearch] = useState("");
	const [loading, setLoading] = useState(true);
	const [inviting, setInviting] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const load = useCallback(async () => {
		setLoading(true);
		setError(null);
		try {
			const [adminResponse, currentResponse] = await Promise.all([
				api.get<Administrator[]>("/admin/administrators"),
				api.get<{ user: { id: string } }>("/auth/me"),
			]);
			setAdministrators(adminResponse.data);
			setCurrentUserId(currentResponse.data.user.id);
		} catch (cause: unknown) {
			setError(
				getErrorMessage(cause, "Unable to load administrator accounts."),
			);
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void load();
	}, [load]);

	const filteredAdministrators = useMemo(() => {
		const query = search.trim().toLowerCase();
		if (!query) return administrators;
		return administrators.filter(
			(account) =>
				account.name.toLowerCase().includes(query) ||
				account.email.toLowerCase().includes(query) ||
				account.role.toLowerCase().includes(query) ||
				account.status.toLowerCase().includes(query),
		);
	}, [administrators, search]);

	async function invite(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setInviting(true);
		try {
			await api.post("/admin/invitations", {
				email: email.trim(),
				role: inviteRole,
			});
			setEmail("");
			toast.success("Invitation sent");
		} catch (cause: unknown) {
			toast.error(getErrorMessage(cause, "Invitation could not be sent."));
		} finally {
			setInviting(false);
		}
	}

	async function updateAdministrator(
		account: Administrator,
		update: {
			role?: Exclude<AdministratorRole, "OWNER">;
			status?: Administrator["status"];
		},
	) {
		if (!window.confirm(`Confirm this access change for ${account.name}?`)) {
			return;
		}
		try {
			const { data } = await api.patch<Administrator>(
				`/admin/administrators/${account._id}`,
				update,
			);
			setAdministrators((current) =>
				current.map((entry) => (entry._id === data._id ? data : entry)),
			);
			toast.success("Administrator access updated");
		} catch (cause: unknown) {
			toast.error(
				getErrorMessage(cause, "Administrator access was not updated."),
			);
		}
	}

	return (
		<PageContainer>
			<PageHeader
				title="Administrators"
				description="Invite trusted team members and review administrative access."
			/>

			<Card className="luxury-card">
				<CardContent className="p-5 sm:p-6">
					<form
						onSubmit={invite}
						className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-end"
					>
						<div className="space-y-2">
							<Label htmlFor="invite-email">Administrator email</Label>
							<Input
								id="invite-email"
								type="email"
								autoComplete="email"
								required
								maxLength={254}
								placeholder="name@company.com"
								value={email}
								onChange={(event) => setEmail(event.target.value)}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="invite-role">Role</Label>
							<select
								id="invite-role"
								className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
								value={inviteRole}
								onChange={(event) =>
									setInviteRole(
										event.target.value as Exclude<AdministratorRole, "OWNER">,
									)
								}
							>
								<option value="ADMIN">Admin</option>
								<option value="RESERVATION_MANAGER">Reservation manager</option>
							</select>
						</div>
						<Button type="submit" disabled={inviting} className="h-9">
							{inviting ? "Sending…" : "Send invitation"}
						</Button>
					</form>
					<p className="mt-3 text-xs text-muted-foreground">
						Invitations are single-use and expire after 48 hours. Owner access
						is never available through invitations.
					</p>
				</CardContent>
			</Card>

			<div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h2 className="font-display text-xl">Access directory</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						{administrators.length} administrator
						{administrators.length === 1 ? "" : "s"}
					</p>
				</div>
				<Input
					aria-label="Search administrators"
					placeholder="Search name, email, role or status"
					value={search}
					onChange={(event) => setSearch(event.target.value)}
					className="sm:max-w-sm"
				/>
			</div>

			<div className="mt-4">
				{error ? (
					<EmptyState
						title="Couldn’t load administrators"
						description={error}
						action={<RetryButton onClick={load} />}
					/>
				) : loading ? (
					<p className="text-sm text-muted-foreground" aria-live="polite">
						Loading administrator accounts…
					</p>
				) : filteredAdministrators.length === 0 ? (
					<EmptyState
						title={
							administrators.length
								? "No matching accounts"
								: "No administrators"
						}
						description={
							administrators.length
								? "Try another name, email, role or status."
								: "Send an invitation to add the first administrator."
						}
					/>
				) : (
					<div className="overflow-x-auto rounded-2xl luxury-panel">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Name</TableHead>
									<TableHead>Email</TableHead>
									<TableHead>Role</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Created</TableHead>
									<TableHead>Last sign in</TableHead>
									<TableHead className="text-right">Access</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredAdministrators.map((account) => {
									const isSelf = account._id === currentUserId;
									const isOwner = account.role === "OWNER";
									return (
										<TableRow key={account._id}>
											<TableCell className="font-medium">
												{account.name}
											</TableCell>
											<TableCell>{account.email}</TableCell>
											<TableCell>
												{isOwner ? (
													<Badge variant="outline">Owner</Badge>
												) : (
													<select
														aria-label={`Role for ${account.name}`}
														className="h-8 rounded-md border border-input bg-background px-2 text-xs"
														value={account.role}
														disabled={isSelf}
														onChange={(event) =>
															void updateAdministrator(account, {
																role: event.target.value as Exclude<
																	AdministratorRole,
																	"OWNER"
																>,
															})
														}
													>
														<option value="ADMIN">Admin</option>
														<option value="RESERVATION_MANAGER">
															Reservation manager
														</option>
													</select>
												)}
											</TableCell>
											<TableCell>
												<Badge
													variant={
														account.status === "ACTIVE" ? "default" : "outline"
													}
												>
													{account.status === "ACTIVE" ? "Active" : "Inactive"}
												</Badge>
											</TableCell>
											<TableCell>
												{new Date(account.createdAt).toLocaleDateString()}
											</TableCell>
											<TableCell>
												{account.lastLoginAt
													? new Date(account.lastLoginAt).toLocaleDateString()
													: "Never"}
											</TableCell>
											<TableCell className="text-right">
												{!isOwner && !isSelf ? (
													<Button
														size="sm"
														variant="outline"
														onClick={() =>
															void updateAdministrator(account, {
																status:
																	account.status === "ACTIVE"
																		? "INACTIVE"
																		: "ACTIVE",
															})
														}
													>
														{account.status === "ACTIVE"
															? "Deactivate"
															: "Activate"}
													</Button>
												) : (
													<span className="text-xs text-muted-foreground">
														{isSelf ? "Your account" : "Protected"}
													</span>
												)}
											</TableCell>
										</TableRow>
									);
								})}
							</TableBody>
						</Table>
					</div>
				)}
			</div>
		</PageContainer>
	);
}
