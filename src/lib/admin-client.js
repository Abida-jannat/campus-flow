// Browser helper for the admin panel. Same contract as apiFetch: never throws, never hangs.
//   const res = await adminFetch("/users?role=teacher");
//   res = { ok, status, data, message, code, requestId }
import { apiFetch } from "@/lib/api-client";

let cached = null; // { token, apiUrl, exp }

async function getToken(force = false) {
  if (!force && cached && cached.exp - Date.now() > 30_000) return { auth: cached };

  const res = await apiFetch("/api/admin/token");
  if (!res.ok) {
    cached = null;
    return { error: res };
  }
  cached = {
    token: res.data.token,
    apiUrl: String(res.data.apiUrl).replace(/\/$/, ""),
    exp: Date.now() + res.data.expiresIn * 1000,
  };
  return { auth: cached };
}

export async function adminFetch(path, options = {}) {
  let { auth, error } = await getToken();
  if (error) return error;

  const send = () =>
    apiFetch(`${auth.apiUrl}/admin${path}`, {
      ...options,
      redirectOn401: false,
      headers: { ...(options.headers || {}), Authorization: `Bearer ${auth.token}` },
    });

  let res = await send();

  // Token expired between "cached" and "used": get a fresh one and retry once.
  if (res.status === 401 && ["TOKEN_EXPIRED", "INVALID_TOKEN"].includes(res.code)) {
    ({ auth, error } = await getToken(true));
    if (error) return error;
    res = await send();
  }

  if (res.code === "NETWORK") {
    res.message = `Cannot reach the admin API at ${auth.apiUrl}. Is the Express server running, and does its CORS_ORIGINS include this website?`;
  }
  return res;
}

export const adminQuery = (params) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== "" && v !== undefined && v !== null) qs.set(k, String(v));
  });
  const text = qs.toString();
  return text ? `?${text}` : "";
};
