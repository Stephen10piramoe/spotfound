import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const BACKEND_API_URL =
  process.env.BACKEND_API_URL ?? "http://localhost:3001";

async function getAuthorizationToken() {
  const cookieStore = await cookies();
  return cookieStore.get("spotfound_session")?.value;
}

export async function GET() {
  const token = await getAuthorizationToken();

  if (!token) {
    return NextResponse.json(
      { message: "You are not authenticated." },
      { status: 401 },
    );
  }

  try {
    const response = await fetch(
      `${BACKEND_API_URL}/administration/commission-settings`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      },
    );

    const result = await response.json();

    return NextResponse.json(result, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: "Unable to retrieve commission settings." },
      { status: 502 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  const token = await getAuthorizationToken();

  if (!token) {
    return NextResponse.json(
      { message: "You are not authenticated." },
      { status: 401 },
    );
  }

  try {
    const body = await request.json();

    const response = await fetch(
      `${BACKEND_API_URL}/administration/commission-settings`,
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
      { message: "Unable to update commission settings." },
      { status: 502 },
    );
  }
}