// Gives each browser a signed visitor id; the library is scoped to it.
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

export const VISITOR_COOKIE = "tp_visitor";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

const readCookie = (header, name) => {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key !== name) continue;
    try {
      return decodeURIComponent(value.join("="));
    } catch {
      return null;
    }
  }
  return null;
};

export function createIdentity({ secret, secure = false }) {
  const sign = (id) =>
    createHmac("sha256", secret).update(id).digest("base64url");
  const verify = (raw) => {
    if (!raw) return null;
    const [id, mac, extra] = raw.split(".");
    if (!id || !mac || extra !== undefined) return null;
    const expected = sign(id);
    const left = Buffer.from(expected);
    const right = Buffer.from(mac);
    if (left.length !== right.length || !timingSafeEqual(left, right))
      return null;
    return id;
  };

  return {
    // Fastify onRequest hook: every request leaves with a stable owner id.
    attach(request, reply) {
      const known = verify(readCookie(request.headers.cookie, VISITOR_COOKIE));
      const ownerId = known ?? `visitor-${randomUUID()}`;
      request.ownerId = ownerId;
      if (!known) {
        const flags = [
          `${VISITOR_COOKIE}=${encodeURIComponent(`${ownerId}.${sign(ownerId)}`)}`,
          "Path=/",
          "HttpOnly",
          "SameSite=Lax",
          `Max-Age=${MAX_AGE_SECONDS}`,
        ];
        if (secure) flags.push("Secure");
        reply.header("set-cookie", flags.join("; "));
      }
      return ownerId;
    },
  };
}
