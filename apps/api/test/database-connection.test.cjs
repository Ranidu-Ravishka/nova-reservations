const assert = require("node:assert/strict");
const { test } = require("node:test");
const mongoose = require("mongoose");
const {
	connectDB,
	formatMongoConnectionFailure,
	isBrokenCaresSrvVersion,
} = require("../dist/config/db.js");

test("MongoDB startup diagnostics identify DNS lookup failures without logging the URI", () => {
	const uri = "mongodb+srv://user:secret@cluster.example.mongodb.net/database";
	const message = formatMongoConnectionFailure(
		Object.assign(
			new Error(
				`querySrv ENOTFOUND _mongodb._tcp.cluster.example.mongodb.net ${uri}`,
			),
			{ code: "ENOTFOUND" },
		),
	);

	assert.match(message, /DNS/);
	assert.match(message, /ENOTFOUND/);
	assert.doesNotMatch(message, /secret|mongodb\+srv:\/\//);
});

test("MongoDB startup diagnostics classify Node SRV parser failures as DNS errors", () => {
	const message = formatMongoConnectionFailure(
		Object.assign(new Error("querySrv EBADRESP"), { code: "EBADRESP" }),
	);

	assert.match(message, /DNS/);
	assert.match(message, /EBADRESP/);
});

test("MongoDB startup diagnostics identify the Node c-ares SRV regression", () => {
	const message = formatMongoConnectionFailure(
		Object.assign(new Error("Unsupported c-ares version"), {
			name: "MongoSrvResolverCompatibilityError",
		}),
	);

	assert.match(message, /SRV resolution is incompatible/);
	assert.match(message, /22\.23\.4/);
});

test("known c-ares SRV regression versions are rejected", () => {
	assert.equal(isBrokenCaresSrvVersion("1.34.7"), true);
	assert.equal(isBrokenCaresSrvVersion("1.34.8"), true);
	assert.equal(isBrokenCaresSrvVersion("1.34.6"), false);
	assert.equal(isBrokenCaresSrvVersion("1.34.9"), false);
	assert.equal(isBrokenCaresSrvVersion("1.35.0"), false);
});

test("MongoDB startup diagnostics distinguish authentication failures", () => {
	assert.match(
		formatMongoConnectionFailure(
			Object.assign(new Error("Authentication failed"), { code: 18 }),
		),
		/authentication/i,
	);
});

test("MongoDB startup diagnostics distinguish server selection timeouts", () => {
	assert.match(
		formatMongoConnectionFailure(
			new Error("Server selection timed out after 15000 ms"),
		),
		/server selection timed out/i,
	);
});

test("MongoDB connection uses bounded selection and socket timeouts", async () => {
	const originalConnect = mongoose.connect;
	let capturedOptions;

	mongoose.connect = async (_uri, options) => {
		capturedOptions = options;
		return mongoose;
	};

	try {
		await connectDB("mongodb://localhost:27017/test");
		assert.deepEqual(capturedOptions, {
			serverSelectionTimeoutMS: 15_000,
			connectTimeoutMS: 10_000,
		});
	} finally {
		mongoose.connect = originalConnect;
	}
});

test("MongoDB startup diagnostics distinguish network timeouts", () => {
	assert.match(
		formatMongoConnectionFailure(
			Object.assign(new Error("Connection timed out"), { code: "ETIMEDOUT" }),
		),
		/network timeout/i,
	);
});

test("MongoDB startup diagnostics distinguish malformed connection configuration", () => {
	assert.match(
		formatMongoConnectionFailure(
			Object.assign(new Error("Invalid connection string"), {
				name: "MongoParseError",
			}),
		),
		/configuration/i,
	);
});

test("MongoDB startup diagnostics identify a missing connection variable", () => {
	assert.match(
		formatMongoConnectionFailure(
			new Error("MONGO_URI environment variable is not set"),
		),
		/configuration/i,
	);
});
