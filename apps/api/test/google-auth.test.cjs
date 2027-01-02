const assert = require("node:assert/strict");
const http = require("node:http");
const { after, before, test } = require("node:test");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { OAuth2Client } = require("google-auth-library");

const jwtSecret = "google-auth-test-secret-with-more-than-32-bytes";
const googleClientId = "test-google-client-id.apps.googleusercontent.com";
const previousJwtSecret = process.env.JWT_SECRET;
const previousGoogleClientId = process.env.GOOGLE_CLIENT_ID;
const credentials = new Map();
const verificationAudiences = [];
const originalVerifyIdToken = OAuth2Client.prototype.verifyIdToken;
let credentialCount = 0;
let requestCount = 0;
let mongo;
let server;
let baseUrl;

OAuth2Client.prototype.verifyIdToken = async function ({ idToken, audience }) {
	verificationAudiences.push(audience);
	const payload = credentials.get(idToken);
	if (!payload || payload.aud !== audience) {
		throw new Error("Mock token verification failed");
	}
	return { getPayload: () => payload };
};

const app = require("../dist/app.js").default;
const { UserModel } = require("../dist/models/User.js");

function createCredential(overrides = {}) {
	const credential = `mock-google-id-token-${++credentialCount}`;
	credentials.set(credential, {
		sub: `google-sub-${credentialCount}`,
		email: `google-user-${credentialCount}@example.test`,
		email_verified: true,
		name: `Google User ${credentialCount}`,
		picture: `https://lh3.googleusercontent.com/profile-${credentialCount}`,
		iss: "https://accounts.google.com",
		aud: googleClientId,
		exp: Math.floor(Date.now() / 1000) + 3600,
		...overrides,
	});
	return credential;
}

async function postAuth(path, body, headers = {}) {
	const forwardedFor = `198.51.100.${(++requestCount % 250) + 1}`;
	return fetch(`${baseUrl}/api/auth/${path}`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"X-Forwarded-For": forwardedFor,
			...headers,
		},
		body: JSON.stringify(body),
	});
}

function bearerToken(user) {
	return jwt.sign(
		{
			id: user._id.toString(),
			role: user.role,
			sessionVersion: user.sessionVersion,
		},
		jwtSecret,
	);
}

before(async () => {
	process.env.JWT_SECRET = jwtSecret;
	process.env.GOOGLE_CLIENT_ID = googleClientId;
	mongo = await MongoMemoryServer.create();
	await mongoose.connect(mongo.getUri());
	server = http.createServer(app);
	await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
	baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
	if (server) {
		await new Promise((resolve, reject) => {
			server.close((error) => (error ? reject(error) : resolve()));
		});
	}
	if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
	if (mongo) await mongo.stop();
	OAuth2Client.prototype.verifyIdToken = originalVerifyIdToken;
	if (previousJwtSecret === undefined) delete process.env.JWT_SECRET;
	else process.env.JWT_SECRET = previousJwtSecret;
	if (previousGoogleClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
	else process.env.GOOGLE_CLIENT_ID = previousGoogleClientId;
});

test("new Google accounts receive a customer role and an HttpOnly application session", async () => {
	const credential = createCredential();
	const identity = credentials.get(credential);
	const response = await postAuth("google", {
		credential,
		audience: "customer",
		role: "OWNER",
	});

	assert.equal(response.status, 200);
	const result = await response.json();
	assert.equal(result.user.email, identity.email);
	assert.equal(result.user.role, "CUSTOMER");
	assert.equal(result.user.googleLinked, true);
	assert.equal(result.user.profilePicture, identity.picture);
	assert.equal("credential" in result, false);
	assert.equal("token" in result, false);

	const account = await UserModel.findById(result.user.id).select(
		"+googleId +password",
	);
	assert.equal(account.googleId, identity.sub);
	assert.equal(account.role, "CUSTOMER");
	assert.equal(account.password, undefined);
	assert.match(response.headers.get("set-cookie"), /HttpOnly/i);

	const sessionCookie = response.headers.get("set-cookie").split(";")[0];
	const sessionToken = sessionCookie.slice(sessionCookie.indexOf("=") + 1);
	const session = jwt.verify(sessionToken, jwtSecret);
	assert.equal(session.id, result.user.id);
	assert.equal(session.role, "CUSTOMER");
	assert.equal(verificationAudiences.at(-1), googleClientId);
});

test("existing linked Google users retain their profile details and role", async () => {
	const credential = createCredential({
		sub: "existing-google-sub",
		email: "existing-google-user@example.test",
		name: "Changed Google Name",
		picture: "https://lh3.googleusercontent.com/new-picture",
	});
	const account = await UserModel.create({
		name: "Saved Account Name",
		email: "existing-google-user@example.test",
		googleId: "existing-google-sub",
		profilePicture: "https://lh3.googleusercontent.com/saved-picture",
		role: "CUSTOMER",
	});

	const response = await postAuth("google", { credential });
	assert.equal(response.status, 200);
	const result = await response.json();
	assert.equal(result.user.id, account._id.toString());
	assert.equal(result.user.name, "Saved Account Name");
	assert.equal(
		result.user.profilePicture,
		"https://lh3.googleusercontent.com/saved-picture",
	);
	assert.equal(result.user.role, "CUSTOMER");
});

test("invalid, expired, wrong-audience, and unverified Google credentials are rejected", async () => {
	const invalidResponse = await postAuth("google", {
		credential: "mock-invalid-google-token-value",
	});
	assert.equal(invalidResponse.status, 401);

	const expiredResponse = await postAuth("google", {
		credential: createCredential({
			exp: Math.floor(Date.now() / 1000) - 1,
		}),
	});
	assert.equal(expiredResponse.status, 401);

	const wrongAudienceResponse = await postAuth("google", {
		credential: createCredential({ aud: "another-client-id" }),
	});
	assert.equal(wrongAudienceResponse.status, 401);

	const unverifiedEmailResponse = await postAuth("google", {
		credential: createCredential({ email_verified: false }),
	});
	assert.equal(unverifiedEmailResponse.status, 401);

	const invalidIssuerResponse = await postAuth("google", {
		credential: createCredential({ iss: "https://untrusted.example.test" }),
	});
	assert.equal(invalidIssuerResponse.status, 401);
	assert.ok(verificationAudiences.every((audience) => audience === googleClientId));
});

test("existing password accounts are not implicitly linked, but can link their verified Google identity", async () => {
	const account = await UserModel.create({
		name: "Password Account",
		email: "password-account@example.test",
		password: "password-account-secret",
		role: "CUSTOMER",
	});
	const credential = createCredential({
		email: account.email,
		name: "Google Profile Name",
	});

	const signInResponse = await postAuth("google", { credential });
	assert.equal(signInResponse.status, 409);
	assert.equal(
		(await UserModel.findById(account._id).select("+googleId")).googleId,
		undefined,
	);

	const linkResponse = await postAuth(
		"google/link",
		{ credential },
		{ Authorization: `Bearer ${bearerToken(account)}` },
	);
	assert.equal(linkResponse.status, 200);
	const linkedAccount = await UserModel.findById(account._id).select("+googleId");
	assert.equal(linkedAccount.googleId, credentials.get(credential).sub);
	assert.equal(linkedAccount.profilePicture, credentials.get(credential).picture);

	const passwordLoginResponse = await postAuth("login", {
		email: account.email,
		password: "password-account-secret",
		audience: "customer",
	});
	assert.equal(passwordLoginResponse.status, 200);

	const otherAccount = await UserModel.create({
		name: "Other Password Account",
		email: "other-password-account@example.test",
		password: "another-password-secret",
		role: "CUSTOMER",
	});
	const duplicateGoogleCredential = createCredential({
		sub: credentials.get(credential).sub,
		email: otherAccount.email,
	});
	const duplicateLinkResponse = await postAuth(
		"google/link",
		{ credential: duplicateGoogleCredential },
		{ Authorization: `Bearer ${bearerToken(otherAccount)}` },
	);
	assert.equal(duplicateLinkResponse.status, 409);
});

test("Google sign-in cannot create or promote administrators", async () => {
	const uninvitedCredential = createCredential({
		email: "uninvited-admin@example.test",
	});
	const rejectedResponse = await postAuth("google", {
		credential: uninvitedCredential,
		audience: "admin",
		role: "OWNER",
	});
	assert.equal(rejectedResponse.status, 403);
	assert.equal(
		await UserModel.exists({ email: "uninvited-admin@example.test" }),
		null,
	);

	const adminCredential = createCredential({
		sub: "linked-admin-google-sub",
		email: "linked-admin@example.test",
	});
	const admin = await UserModel.create({
		name: "Existing Administrator",
		email: "linked-admin@example.test",
		googleId: "linked-admin-google-sub",
		role: "ADMIN",
	});
	const adminResponse = await postAuth("google", {
		credential: adminCredential,
		audience: "admin",
		role: "OWNER",
	});
	assert.equal(adminResponse.status, 200);
	assert.equal((await adminResponse.json()).user.role, "ADMIN");

	const customerAudienceResponse = await postAuth("google", {
		credential: adminCredential,
		audience: "customer",
	});
	assert.equal(customerAudienceResponse.status, 403);
	assert.equal((await UserModel.findById(admin._id)).role, "ADMIN");
});

test("duplicate-key races resolve to the Google account instead of creating duplicates", async () => {
	const credential = createCredential({
		email: "raced-google-user@example.test",
		sub: "raced-google-sub",
	});
	const originalCreate = UserModel.create;
	let simulatedRace = false;
	UserModel.create = async function (document, ...args) {
		if (document.email === "raced-google-user@example.test" && !simulatedRace) {
			simulatedRace = true;
			await originalCreate.call(this, document, ...args);
			const error = new Error("Duplicate account created concurrently");
			error.code = 11000;
			throw error;
		}
		return originalCreate.call(this, document, ...args);
	};

	try {
		const response = await postAuth("google", { credential });
		assert.equal(response.status, 200);
		assert.equal(
			await UserModel.countDocuments({
				email: "raced-google-user@example.test",
			}),
			1,
		);
	} finally {
		UserModel.create = originalCreate;
	}
});
