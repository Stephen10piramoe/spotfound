import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const BACKEND_API_URL =
  process.env.BACKEND_API_URL ?? "http://localhost:3001";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(
  request: Request,
  context: RouteContext,
) {
  const { id } = await context.params;

  if (!id) {
    return NextResponse.json(
      { message: "A user ID is required." },
      { status: 400 },
    );
  }

  const cookieStore = await cookies();
  const token = cookieStore.get("spotfound_session")?.value;

  console.log("[STATUS PROXY ROUTE REACHED]", {
    userId: id,
    sessionCookiePresent: Boolean(token),
  });

  if (!token) {
    return NextResponse.json(
      { message: "You are not authenticated." },
      { status: 401 },
    );
  }

  const authorizationHeader = `Bearer ${token}`;

  console.log("[STATUS PROXY DIAGNOSTIC]", {
    userIdPresent: Boolean(id),
    sessionCookiePresent: Boolean(token),
    outgoingAuthorizationPresent: Boolean(authorizationHeader),
  });

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "A valid JSON request body is required." },
      { status: 400 },
    );
  }

  try {
    const response = await fetch(
      `${BACKEND_API_URL}/administration/users/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: authorizationHeader,
        },
        body: JSON.stringify(body),
        cache: "no-store",
      },
    );

    const result = await response.json();

    return NextResponse.json(result, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: "Unable to update the user account status." },
      { status: 502 },
    );
  }
}



