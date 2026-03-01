import { NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  hashPassword,
  signJwt,
} from "@/lib/auth";
import { createUser } from "@/lib/user-store";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    const body = await request.json();
    const fullName = body?.fullName?.trim() || "";
    const email = body?.email?.trim() || "";
    const password = body?.password || "";
    const confirmPassword = body?.confirmPassword || "";

    if (!fullName || !email || !password || !confirmPassword) {
      return NextResponse.json(
        { message: "All fields are required." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { message: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { message: "Passwords do not match." },
        { status: 400 }
      );
    }

    const passwordHash = hashPassword(password);
    const user = await createUser({ fullName, email, passwordHash });

    if (!user) {
      return NextResponse.json(
        { message: "User already exists." },
        { status: 409 }
      );
    }

    const token = signJwt({
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
    });

    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
        },
      },
      { status: 201 }
    );

    response.cookies.set(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
    return response;
  } catch {
    return NextResponse.json(
      { message: "Invalid request payload." },
      { status: 400 }
    );
  }
}
