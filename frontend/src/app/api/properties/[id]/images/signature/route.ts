import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const BACKEND_API_URL =
  process.env.BACKEND_API_URL ?? "http://localhost:3001";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const cookieStore = await cookies();
  const token = cookieStore.get("spotfound_session")?.value;

  if (!token) {
    return NextResponse.json(
      { message: "You are not authenticated." },
      { status: 401 },
    );
  }

  try {
    const { id } = await context.params;

    const response = await fetch(
      `${BACKEND_API_URL}/properties/${encodeURIComponent(id)}/images/signature`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      },
    );

    const body = await response.text();

    try {
      return NextResponse.json(JSON.parse(body), {
        status: response.status,
      });
    } catch {
      return new NextResponse(body, {
        status: response.status,
      });
    }
  } catch {
    return NextResponse.json(
      { message: "Unable to create an image upload signature." },
      { status: 502 },
    );
  }
}