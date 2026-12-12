import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const BACKEND_API_URL =
  process.env.BACKEND_API_URL ?? "http://localhost:3001";

interface RouteContext {
  params: Promise<{ requestId: string }>;
}

export async function PATCH(
  request: Request,
  context: RouteContext,
) {
  const { requestId } = await context.params;

  if (!requestId) {
    return NextResponse.json(
      { message: "An inspection request ID is required." },
      { status: 400 },
    );
  }

  const cookieStore = await cookies();
  const token = cookieStore.get("spotfound_session")?.value;

  if (!token) {
    return NextResponse.json(
      { message: "You are not authenticated." },
      { status: 401 },
    );
  }

  try {
    const body = await request.json();

    const response = await fetch(
      `${BACKEND_API_URL}/properties/inspection-requests/${encodeURIComponent(requestId)}/landlord-response`,
      {
        method: "PATCH",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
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
      { message: "Unable to submit the landlord response." },
      { status: 502 },
    );
  }
}