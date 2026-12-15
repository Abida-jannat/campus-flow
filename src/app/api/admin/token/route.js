import { route, ok, ApiError } from "@/lib/api";
import { signAdminToken } from "@/lib/admin-token";

const TTL_SECONDS = 300;

// GET /api/admin/token
// A logged-in ADMIN gets a 5-minute token for the Express admin API. Anyone else gets 403.
export const GET = route(
  async ({ user }) => {
    if (user.role !== "admin") {
      throw new ApiError(403, "FORBIDDEN", "This area is for administrators only");
    }

    const secret = process.env.ADMIN_API_SECRET;
    if (!secret || secret.length < 16) {
      throw new ApiError(
        503,
        "ADMIN_NOT_CONFIGURED",
        "ADMIN_API_SECRET is missing or too short on the website. Add the same secret to the website and the Express server."
      );
    }

    const apiUrl = (process.env.ADMIN_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");
    const token = signAdminToken({ sub: user.id, email: user.email, name: user.name, role: "admin" }, secret, TTL_SECONDS);

    return ok({ token, expiresIn: TTL_SECONDS, apiUrl });
  },
  { access: "user", db: false }
);
