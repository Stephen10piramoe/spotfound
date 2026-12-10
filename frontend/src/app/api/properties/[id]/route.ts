import { NextResponse } from "next/server";

const BACKEND_API_URL =
  process.env.BACKEND_API_URL ?? "http://localhost:3001";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;

    const response = await fetch(
      `${BACKEND_API_URL}/properties/${encodeURIComponent(id)}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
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
      { message: "Unable to retrieve property details." },
      { status: 502 },
    );
  }
}