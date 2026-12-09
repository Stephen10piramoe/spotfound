import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const BACKEND_API_URL =
  process.env.BACKEND_API_URL ?? "http://localhost:3001";

async function forwardResponse(response: Response) {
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
}

// Public property search
export async function GET(request: NextRequest) {
  try {
    const queryString = request.nextUrl.searchParams.toString();

    const response = await fetch(
      `${BACKEND_API_URL}/properties${queryString ? `?${queryString}` : ""}`,
      {
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
      },
    );

    return forwardResponse(response);
  } catch {
    return NextResponse.json(
      { message: "Unable to retrieve properties." },
      { status: 502 },
    );
  }
}

// Create a landlord property draft
export async function POST(request: NextRequest) {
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

    const response = await fetch(
      `${BACKEND_API_URL}/properties`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
        cache: "no-store",
      },
    );

    return forwardResponse(response);
  } catch {
    return NextResponse.json(
      { message: "Unable to create the property." },
      { status: 502 },
    );
  }
}