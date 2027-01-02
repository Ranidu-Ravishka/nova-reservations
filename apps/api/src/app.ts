import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import { errorHandler } from "./middleware/error.middleware";
import adminRoutes from "./routes/admin.routes";
import amenityRoutes from "./routes/amenity.routes";
import authRoutes from "./routes/auth.routes";
import availabilityRoutes from "./routes/availability.routes";
import hotelRoutes from "./routes/hotel.routes";
import paymentRoutes from "./routes/payment.routes";
import reservationRoutes from "./routes/reservation.routes";
import reviewRoutes from "./routes/review.routes";
import roomRoutes from "./routes/room.routes";
import staffRoutes from "./routes/staff.routes";
import transportRoutes from "./routes/transport.routes";
import transportRequestRoutes from "./routes/transportRequest.routes";
import userRoutes from "./routes/user.routes";
import { csrfProtection, isAllowedOrigin } from "./services/auth.service";

const app = express();
app.set("trust proxy", 1);

/* ---------------- CORS ---------------- */

app.use(
	cors({
		origin: (origin, callback) => {
			callback(null, !origin || isAllowedOrigin(origin));
		},
		credentials: true,
	}),
);

/* ---------------- MIDDLEWARE ---------------- */

app.use(express.json({ limit: "1mb" }));
app.use(csrfProtection);

/* ---------------- ROUTES ---------------- */

app.use("/api/hotels", hotelRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/transports", transportRoutes);
app.use("/api/transport-requests", transportRequestRoutes);
app.use("/api/reservations", reservationRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/amenities", amenityRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/availability", availabilityRoutes);
app.use("/api/admin", adminRoutes);

/* ---------------- HEALTH CHECK ---------------- */

app.get("/", (_, res) => {
	res.send("Nova Reservations API running 🚀");
});

app.get("/api/health", (_, res) => {
	const databaseReady = mongoose.connection.readyState === 1;
	res.status(databaseReady ? 200 : 503).json({
		status: databaseReady ? "ok" : "unhealthy",
		database: databaseReady ? "connected" : "disconnected",
	});
});

/* ---------------- TEST ROUTES ---------------- */

app.get("/api/payments-test", (_, res) => {
	res.send("Payments route works");
});

app.use(errorHandler);

export default app;
