import { NextRequest, NextResponse } from "next/server";

const BACKEND_API_URL =
  process.env.BACKEND_API_URL ?? "http://localhost:3001";

export async function POST(request: NextRequest) {
  try {
    const credentials = await request.json();

    const backendResponse = await fetch(
      `${BACKEND_API_URL}/auth/login`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(credentials),
        cache: "no-store",
      },
    );

    const result = await backendResponse.json();

    if (!backendResponse.ok) {
      return NextResponse.json(result, {
        status: backendResponse.status,
      });
    }

    if (
      typeof result.accessToken !== "string" ||
      !result.accessToken
    ) {
      return NextResponse.json(
        { message: "The authentication server returned an invalid response." },
        { status: 502 },
      );
    }

    const response = NextResponse.json(
      {
        user: result.user,
        expiresIn: result.expiresIn,
      },
      { status: 200 },
    );

    response.cookies.set({
      name: "spotfound_session",
      value: result.accessToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: Math.min(
        Number(result.expiresIn) || 900,
        900,
      ),
    });

    return response;
  } catch {
    return NextResponse.json(
      { message: "Unable to complete login. Please try again." },
      { status: 500 },
    );
  }
}