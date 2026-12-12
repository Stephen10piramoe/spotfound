import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const BACKEND_API_URL =
  process.env.BACKEND_API_URL ?? "http://localhost:3001";

interface RouteContext {
  params: Promise<{ id: string }>;
}

async function handleFavourite(
  method: "POST" | "DELETE",
  context: RouteContext,
) {
  const { id } = await context.params;

  if (!id) {
    return NextResponse.json(
      { message: "A property ID is required." },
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
    const response = await fetch(
      `${BACKEND_API_URL}/properties/${encodeURIComponent(id)}/favourite`,
      {
        method,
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
      { message: "Unable to update the favourite property." },
      { status: 502 },
    );
  }
}

export async function POST(
  _request: Request,
  context: RouteContext,
) {
  return handleFavourite("POST", context);
}

export async function DELETE(
  _request: Request,
  context: RouteContext,
) {
  return handleFavourite("DELETE", context);
}