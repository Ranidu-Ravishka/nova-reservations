import { type NextRequest, NextResponse } from "next/server";

const backendBaseUrl =
	process.env.NEXT_PUBLIC_API_BASE_URL ||
	process.env.NEXT_PUBLIC_API_URL ||
	process.env.API_BASE_URL ||
	process.env.API_URL ||
	"http://localhost:4000";

async function proxy(request: NextRequest, method: string, path: string[]) {
	const targetUrl = new URL(`/api/${path.join("/")}`, backendBaseUrl);
	if (request.nextUrl.search) targetUrl.search = request.nextUrl.search;

	const headers = new Headers(request.headers);
	headers.delete("host");

	const init: RequestInit = { method, headers };
	if (method !== "GET" && method !== "HEAD") {
		init.body = request.body;
		// @ts-expect-error Required by Node's streaming fetch implementation.
		init.duplex = "half";
	}

	let response: Response;
	try {
		response = await fetch(targetUrl.toString(), init);
	} catch {
		return NextResponse.json(
			{ message: "Backend API unavailable" },
			{ status: 502 },
		);
	}

	const responseHeaders = new Headers(response.headers);
	responseHeaders.delete("content-encoding");
	responseHeaders.delete("content-length");

	return new NextResponse(response.body, {
		status: response.status,
		headers: responseHeaders,
	});
}

type RouteContext = { params: Promise<{ path: string[] }> };

export async function GET(request: NextRequest, context: RouteContext) {
	return proxy(request, "GET", (await context.params).path);
}

export async function POST(request: NextRequest, context: RouteContext) {
	return proxy(request, "POST", (await context.params).path);
}

export async function PUT(request: NextRequest, context: RouteContext) {
	return proxy(request, "PUT", (await context.params).path);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
	return proxy(request, "PATCH", (await context.params).path);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
	return proxy(request, "DELETE", (await context.params).path);
}
