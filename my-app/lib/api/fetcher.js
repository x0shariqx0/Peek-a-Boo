/**
 * Standard fetcher function for SWR hooks.
 * Automatically parses JSON and extracts structured error envelopes.
 */
export async function fetcher(url) {
  const response = await fetch(url);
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

