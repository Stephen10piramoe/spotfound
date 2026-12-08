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
      { message: "An image ID is required." },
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

    const backendResponse = await fetch(
      `${BACKEND_API_URL}/administration/images/${encodeURIComponent(id)}/reject`,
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

    const result = await backendResponse.json();

    return NextResponse.json(result, {
      status: backendResponse.status,
    });
  } catch {
    return NextResponse.json(
      { message: "Unable to reject the property image." },
      { status: 502 },
    );
  }
}
