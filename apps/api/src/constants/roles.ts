export const Roles = {
	OWNER: "OWNER",
	ADMIN: "ADMIN",
	RESERVATION_MANAGER: "RESERVATION_MANAGER",
	CUSTOMER: "CUSTOMER",
	STAFF: "STAFF",
	USER: "USER",
} as const;

export type Role = (typeof Roles)[keyof typeof Roles];
