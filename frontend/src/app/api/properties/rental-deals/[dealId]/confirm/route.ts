import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const BACKEND_API_URL =
  process.env.BACKEND_API_URL ?? "http://localhost:3001";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ dealId: string }> },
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
    const { dealId } = await params;
    const body = await request.json();

    const response = await fetch(
      `${BACKEND_API_URL}/properties/rental-deals/${encodeURIComponent(dealId)}/confirm`,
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
      { message: "Unable to confirm the rental deal." },
      { status: 502 },
    );
  }
}