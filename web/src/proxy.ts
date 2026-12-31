import { NextResponse, type NextRequest } from "next/server";

// A convenience redirect only. The API checks the token on every request.
export function proxy(request: NextRequest) {
  if (request.cookies.has("gl_session")) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = { matcher: ["/", "/systems/:path*"] };
