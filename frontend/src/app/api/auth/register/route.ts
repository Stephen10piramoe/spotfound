import { NextRequest, NextResponse } from "next/server";

const BACKEND_API_URL =
  process.env.BACKEND_API_URL ?? "http://localhost:3001";

export async function POST(request: NextRequest) {
  try {
    const registrationData = await request.json();

    const backendResponse = await fetch(
      `${BACKEND_API_URL}/auth/register`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(registrationData),
        cache: "no-store",
      },
    );

    const result = await backendResponse.json().catch(() => null);

    if (!backendResponse.ok) {
      return NextResponse.json(
        result ?? { message: "Registration failed. Please try again." },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(result, {
      status: backendResponse.status,
    });
  } catch {
    return NextResponse.json(
      { message: "Unable to complete registration. Please try again." },
      { status: 500 },
    );
  }
}
