import { NextResponse } from "next/server";

// D8: nonce-based CSP for every page (LIFTER_INTEGRATION_SPEC.md 8).
// A fresh nonce per request; Next.js applies it to its own scripts, and the
// root layout reads it from `x-nonce` for the inline theme script. With
// 'strict-dynamic', scripts loaded by those trusted scripts are allowed;
// 'unsafe-inline' and 'unsafe-eval' are gone (eval only in development, for
// React's debugging). Styles keep 'unsafe-inline' for style attributes.
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * S8: a state-changing API request from a browser must come from this site.
 * Browsers send Origin on every cross-origin POST (and Sec-Fetch-Site), so a
 * form or fetch on another site, including a text/plain "simple" request,
 * is refused here. Clients without either header (curl, scripts) carry no
 * ambient cookies and are left to the route checks.
 */
function isSameOriginRequest(request) {
  const origin = request.headers.get("origin");
  if (origin) {
    let originHost;
    try {
      originHost = new URL(origin).host;
    } catch {
      return false;
    }
    const hosts = [request.headers.get("host"), request.headers.get("x-forwarded-host")]
      .filter(Boolean)
      .map((h) => h.split(",")[0].trim());
    return hosts.includes(originHost);
  }
  const site = request.headers.get("sec-fetch-site");
  return !site || site === "same-origin" || site === "none";
}

function apiProxy(request) {
  if (!SAFE_METHODS.has(request.method) && !isSameOriginRequest(request)) {
    return NextResponse.json(
      {
        success: false,
        message: "Cross-origin request refused.",
        data: null,
        error: { code: "CROSS_ORIGIN", message: "Cross-origin request refused." },
      },
      { status: 403 }
    );
  }
  return NextResponse.next();
}

export function proxy(request) {
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return apiProxy(request);
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  // The dashboard layout returns here after a session refresh (S2).
  requestHeaders.set("x-pkb-path", request.nextUrl.pathname + request.nextUrl.search);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    "/api/:path*",
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
