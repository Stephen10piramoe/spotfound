import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_API_URL =
  process.env.BACKEND_API_URL ?? "http://localhost:3001";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("spotfound_session")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Authentication required." },
        { status: 401 },
      );
    }

    const response = await fetch(
      `${BACKEND_API_URL}/properties/my-properties`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      },
    );

    const responseBody = await response.text();

    try {
      return NextResponse.json(JSON.parse(responseBody), {
        status: response.status,
      });
    } catch {
      return new NextResponse(responseBody, {
        status: response.status,
      });
    }
  } catch {
    return NextResponse.json(
      { message: "Unable to retrieve your properties." },
      { status: 502 },
    );
  }
}