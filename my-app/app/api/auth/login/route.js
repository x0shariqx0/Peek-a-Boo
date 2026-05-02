import { NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  signJwt,
  verifyPassword,
} from "@/lib/auth/index";
import { enforceRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";
import { findUserByEmail } from "@/lib/users/store";

export const runtime = "nodejs";

export async function POST(request) {
  const rateLimit = enforceRateLimit(request, "auth:login", {
    maxAttempts: 10,
    windowMs: 10 * 60 * 1000,
  });

  if (rateLimit.limited) {
    return NextResponse.json(
      {
        message:
          "Too many login attempts from this network. Please try again later.",
      },
      { status: 429, headers: rateLimitHeaders(rateLimit) }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Invalid request payload." },
      { status: 400 }
    );
  }

  try {
    const email = body?.email?.trim() || "";
    const password = body?.password || "";

    if (!email || !password) {
      return NextResponse.json(
        { message: "Email and password are required." },
        { status: 400 }
      );
    }

    const user = await findUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { message: "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = signJwt({
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });

    const response = NextResponse.json({
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });

    response.cookies.set(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
    return response;
  } catch {
    return NextResponse.json(
      { message: "Failed to complete login." },
      { status: 500 }
    );
  }
}

