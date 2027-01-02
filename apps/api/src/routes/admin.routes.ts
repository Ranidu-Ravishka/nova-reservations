import { Router } from "express";
import { getDashboardStats } from "../controllers/admin.controller";
import {
	inviteAdministrator,
	listAdministrators,
	updateAdministrator,
} from "../controllers/auth.controller";
import {
	requireAdmin,
	requireAdminManager,
} from "../middleware/admin.middleware";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.get("/dashboard", requireAuth, requireAdmin, getDashboardStats);
router.get(
	"/administrators",
	requireAuth,
	requireAdminManager,
	listAdministrators,
);
router.post(
	"/invitations",
	requireAuth,
	requireAdminManager,
	inviteAdministrator,
);
router.patch(
	"/administrators/:id",
	requireAuth,
	requireAdminManager,
	updateAdministrator,
);

export default router;
