/** @type {import('next').NextConfig} */
const securityHeaders = [
  {
    key: "X-DNS-Prefetch-Control",
    value: "on",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  {
    key: "X-Permitted-Cross-Domain-Policies",
    value: "none",
  },
];

const nextConfig = {
  // Keep the dev badge clear of the sidebar account row.
  devIndicators: { position: "bottom-right" },
  output: "standalone",
  poweredByHeader: false,
  experimental: {
    // proxy.js runs on every request and buffers the body, which Next caps at
    // 10 MB by default: a larger upload reached /api/jobs cut short ("Failed to
    // parse body as FormData"). POST /api/jobs takes a 20 MB binary, a 5 MB
    // hints trace and a 256 KB extern map, plus multipart overhead.
    proxyClientMaxBodySize: "26mb",
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        // Pages get a nonce-based CSP from proxy.js (D8). API responses are
        // data only: nothing in them may load or run.
        source: "/api/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'" },
        ],
      },
    ];
  },
};

export default nextConfig;
