import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const BACKEND_API_URL =
  process.env.BACKEND_API_URL ?? "http://localhost:3001";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("spotfound_session")?.value;

  if (!token) {
    return NextResponse.json(
      { message: "You are not authenticated." },
      { status: 401 },
    );
  }

  try {
    const backendResponse = await fetch(
      `${BACKEND_API_URL}/auth/me`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      },
    );

    const result = await backendResponse.json();

    if (!backendResponse.ok) {
      const response = NextResponse.json(result, {
        status: backendResponse.status,
      });

      if (backendResponse.status === 401) {
        response.cookies.delete("spotfound_session");
      }

      return response;
    }

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "Unable to retrieve your account profile." },
      { status: 502 },
    );
  }
}