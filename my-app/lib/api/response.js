import { NextResponse } from "next/server";

/**
 * Standard Success Response Envelope
 * 
 * Shape:
 * {
 *   "success": true,
 *   "data": <payload>,
 *   ...<top-level properties for backwards compatibility>,
 *   "error": null,
 *   "meta": {
 *     "timestamp": "...",
 *     ...
 *   }
 * }
 */
export function apiSuccess(data = null, status = 200, meta = {}, headers = {}) {
  const isObject = data && typeof data === "object" && !Array.isArray(data);
  const payload = {
    success: true,
    ...(isObject ? data : {}),
    data,
    error: null,
    meta: {
      timestamp: new Date().toISOString(),
      ...meta,
    },
  };

  return NextResponse.json(payload, { status, headers });
}

/**
 * Standard Error Response Envelope
 * 
 * Shape:
 * {
 *   "success": false,
 *   "message": "...", // Top-level backward compatibility alias
 *   "data": null,
 *   "error": {
 *     "code": "BAD_REQUEST",
 *     "message": "...",
 *     "details": [ ... ]
 *   },
 *   "meta": {
 *     "timestamp": "...",
 *     ...
 *   }
 * }
 */
export function apiError(
  message,
  status = 400,
  code = "BAD_REQUEST",
  details = null,
  meta = {},
  headers = {}
) {
  const payload = {
    success: false,
    message,
    data: null,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
    meta: {
      timestamp: new Date().toISOString(),
      ...meta,
    },
  };

  return NextResponse.json(payload, { status, headers });
}
