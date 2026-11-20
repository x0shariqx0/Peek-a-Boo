import {
  AUTH_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  getAuthCookieOptions,
  getRefreshCookieOptions,
  verifyRefreshToken,
} from "@/lib/auth/index";
import { revokeSession } from "@/lib/auth/sessions";
import { apiSuccess } from "@/lib/api/response";

export const runtime = "nodejs";

export async function POST(request) {
  // If refresh token exists, revoke this specific session in DB
  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
  if (refreshToken) {
    const payload = verifyRefreshToken(refreshToken);
    if (payload?.jti) {
      try {
        await revokeSession(payload.jti);
      } catch {
        // Non-blocking
      }
    }
  }

  const response = apiSuccess({ loggedOut: true });

  response.cookies.set(AUTH_COOKIE_NAME, "", {
    ...getAuthCookieOptions(),
    maxAge: 0,
  });

  response.cookies.set(REFRESH_COOKIE_NAME, "", {
    ...getRefreshCookieOptions(),
    maxAge: 0,
  });

  return response;
}
