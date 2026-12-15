// Server-only. Signs the short-lived token that lets the admin panel call the Express API.
// The Express server verifies it with the same ADMIN_API_SECRET (see campusflow-server).
import crypto from "node:crypto";

const ISSUER = "campusflow-client";
const AUDIENCE = "campusflow-admin-api";
const b64 = (value) => Buffer.from(typeof value === "string" ? value : JSON.stringify(value)).toString("base64url");

export function signAdminToken(claims, secret, ttlSeconds = 300) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64({ alg: "HS256", typ: "JWT" });
  const payload = b64({ iss: ISSUER, aud: AUDIENCE, iat: now, exp: now + ttlSeconds, ...claims });
  const signature = crypto.createHmac("sha256", secret).update(`${header}.${payload}`).digest("base64url");
  return `${header}.${payload}.${signature}`;
}
