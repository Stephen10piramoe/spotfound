import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const BACKEND_API_URL =
  process.env.BACKEND_API_URL ?? "http://localhost:3001";

interface RouteContext {
  params: Promise<{ id: string; imageId: string }>;
}

export async function DELETE(
  _request: Request,
  context: RouteContext,
) {
  const { id, imageId } = await context.params;

  if (!id || !imageId) {
    return NextResponse.json(
      { message: "Property ID and image ID are required." },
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
      `${BACKEND_API_URL}/properties/${encodeURIComponent(id)}/images/${encodeURIComponent(imageId)}`,
      {
        method: "DELETE",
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
      { message: "Unable to delete the property image." },
      { status: 502 },
    );
  }
}
