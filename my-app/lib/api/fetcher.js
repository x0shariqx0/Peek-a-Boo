let refreshing = null;

/**
 * Rotate the session once, shared by concurrent callers. Resolves true on
 * success, false when the session is gone (sign in again), and null on a
 * network or server error (try again later).
 */
export function refreshSession() {
  if (!refreshing) {
    refreshing = fetch("/api/auth/refresh", { method: "POST" })
      .then((res) => (res.ok ? true : res.status === 401 ? false : null))
      .catch(() => null)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

/**
 * Standard fetcher function for SWR hooks.
 * Automatically parses JSON and extracts structured error envelopes.
 * A 401 triggers one session refresh and one retry (S2).
 */
export async function fetcher(url) {
  let response = await fetch(url);
  if (response.status === 401 && (await refreshSession())) {
    response = await fetch(url);
  }
  const data = await response.json();

  if (!response.ok) {
    const error = new Error(
      data?.error?.message || data?.message || "An error occurred while fetching data."
    );
    error.status = response.status;
    error.info = data;
    throw error;
  }

  return data;
}
