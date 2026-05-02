import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  signJwt,
  verifyJwt,
} from "@/lib/auth/index";
import { findUserById, updateUserProfile } from "@/lib/users/store";

export const runtime = "nodejs";

async function getAuthPayload() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  const payload = verifyJwt(token);
  if (!payload?.sub) {
    return null;
  }
  return payload;
}

export async function GET() {
  const payload = await getAuthPayload();
  if (!payload) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const user = await findUserById(payload.sub);
  if (!user) {
    return NextResponse.json({ message: "User not found." }, { status: 404 });
  }

  return NextResponse.json({
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    },
  });
}

export async function PATCH(request) {
  try {
    const payload = await getAuthPayload();
    if (!payload) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json();
    const fullName = body?.fullName?.trim() || "";
    const email = body?.email?.trim() || "";

    if (!fullName || !email) {
      return NextResponse.json(
        { message: "Full name and email are required." },
        { status: 400 }
      );
    }

    if (!email.includes("@") || email.length < 5) {
      return NextResponse.json(
        { message: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    const { user, error } = await updateUserProfile(payload.sub, {
      fullName,
      email,
    });

    if (error === "not_found") {
      return NextResponse.json({ message: "User not found." }, { status: 404 });
    }

    if (error === "email_taken") {
      return NextResponse.json(
        { message: "Email already in use." },
        { status: 409 }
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
      { message: "Invalid request payload." },
      { status: 400 }
    );
  }
}

