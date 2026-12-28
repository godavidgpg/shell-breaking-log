// Plain Request/Response and relative paths with the extension, so the tests can load this file without the bundler.
import { dbMode, query } from "../../../../../lib/analytics/db.ts";
import { cookieValue, SESSION_COOKIE, verifySession } from "../../../../../lib/session.ts";

/** Deletes everything recorded for one visitor: the owner's way to take their own device out of the numbers. */
export async function POST(request: Request) {
  // proxy.ts guards /api/admin; checked again here because this one deletes.
  if (!verifySession(cookieValue(request, SESSION_COOKIE))) return Response.json({ error: "unauthorized" }, { status: 401 });
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) return Response.json({ error: "forbidden" }, { status: 403 });
  const visitor = String((await request.formData()).get("visitor") ?? "");
  if (/^[a-z0-9]{8,32}$/.test(visitor) && dbMode() !== "none") await query(`delete from pulse_events where visitor = $1::text`, [visitor]);
  return Response.redirect(new URL("/admin/analytics?tab=visitors", request.url), 303);
}
