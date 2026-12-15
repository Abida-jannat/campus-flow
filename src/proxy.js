import { NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Runs BEFORE the page is sent. Visitors without a session cookie are redirected
// to the login page immediately, instead of downloading the whole page first and
// being redirected by JavaScript afterwards.
// (This only checks that a cookie exists - cheap, no database. Real permission
// checks still happen inside every API route.)
export function proxy(request) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/auth/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/teacher/:path*", "/admin/:path*"],
};
