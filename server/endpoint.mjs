// Checks shared by every endpoint: method, same site, setup and request limits.
import { isConfigured } from "./cloudflare.mjs";

const WINDOW_MS = 60_000;

function sameSite(req) {
  try {
    return new URL(req.headers.origin).host === req.headers.host;
  } catch {
    return false;
  }
}

// Best effort only: each server instance has its own counts. Cloudflare
// enforces the real daily limit, and its free plan cannot run up a bill.
function limiter(perVisitor, perInstance) {
  const visits = new Map();
  const allowed = (key, limit, now) => {
    const recent = (visits.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
    if (recent.length >= limit) return false;
    recent.push(now);
    visits.set(key, recent);
    if (visits.size > 1000) visits.delete(visits.keys().next().value);
    return true;
  };
  return (req) => {
    const now = Date.now();
    return allowed(`visitor:${req.headers["x-real-ip"] ?? "unknown"}`, perVisitor, now) && allowed("instance", perInstance, now);
  };
}

/** An error with an HTTP status that the visitor's browser may see. */
export class RequestError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}

/** Wraps `handle(req, res)` as a POST endpoint. Limits are requests a minute. */
export function postEndpoint({ perVisitor, perInstance }, handle) {
  const withinLimits = limiter(perVisitor, perInstance);
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    try {
      if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        throw new RequestError(405, "method_not_allowed");
      }
      if (!sameSite(req)) throw new RequestError(403, "forbidden");
      if (!isConfigured()) throw new RequestError(503, "unavailable");
      if (!withinLimits(req)) throw new RequestError(429, "too_many_requests");
      await handle(req, res);
    } catch (error) {
      if (error instanceof RequestError) return res.status(error.status).json({ error: error.message });
      console.error("model_error", error?.name, error?.message);
      return res.status(502).json({ error: "unavailable" });
    }
  };
}

export function jsonBody(req) {
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    if (body && typeof body === "object") return body;
  } catch {
    // Reported below.
  }
  throw new RequestError(400, "invalid_json");
}
