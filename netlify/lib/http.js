export const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const MAX_BODY = 50_000; // characters

/** The request's JSON object, or null when it is missing, too large or malformed. */
export async function readJson(req) {
  if (Number(req.headers.get("content-length")) > MAX_BODY) return null;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return null;
    const body = JSON.parse(raw);
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}
