import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json(
    { message: "You have been logged out successfully." },
    { status: 200 },
  );

  response.cookies.set({
    name: "spotfound_session",
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  return response;
}