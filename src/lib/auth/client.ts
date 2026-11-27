/**
 * Browser-side calls to /api/auth/*. Credentials go to our own server, which
 * sets the httpOnly session cookie; no auth token is ever exposed to page
 * JavaScript.
 */
export async function postAuth<T extends Record<string, unknown> = Record<string, unknown>>(
  path: string,
  body: Record<string, unknown> = {}
): Promise<{ ok: true; data: T } | { ok: false; error: string; status: number }> {
  try {
    const response = await fetch(`/api/auth/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok) return { ok: true, data: data as T };
    return {
      ok: false,
      status: response.status,
      error: data?.error?.message || "Something went wrong. Please try again.",
    };
  } catch {
    return { ok: false, status: 0, error: "We could not reach the server. Check your connection and try again." };
  }
}
