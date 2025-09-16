import { NextResponse } from "next/server";
import { verifySessionJwt } from "./lib/jwt";

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith("/protected")) return NextResponse.next();

  const siweToken = request.cookies.get("siwe-session")?.value;
  const nextAuthToken = request.cookies.get("next-auth.session-token")?.value || request.cookies.get("__Secure-next-auth.session-token")?.value;

  if (siweToken) {
    try {
      await verifySessionJwt(siweToken);
      return NextResponse.next();
    } catch {}
  }

  if (nextAuthToken) {
    return NextResponse.next();
  }

  return NextResponse.redirect(new URL("/", request.url));
}

export const config = {
  matcher: ["/protected/:path*"],
};


