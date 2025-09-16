import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SiweMessage } from "siwe";
import { createSessionJwt, SESSION_COOKIE } from "@/lib/jwt";

export async function POST(request) {
  try {
    const { message, signature } = await request.json();
    if (!message || !signature) {
      return NextResponse.json({ error: "Missing message or signature" }, { status: 400 });
    }

    const cookieStore = cookies();
    const nonce = cookieStore.get("siwe-nonce")?.value;
    if (!nonce) {
      return NextResponse.json({ error: "Missing nonce" }, { status: 400 });
    }

    const siweMessage = new SiweMessage(message);
    const domain = request.headers.get("host") || undefined;
    const fields = await siweMessage.verify({ signature, nonce, domain });
    if (!fields?.success) {
      const reason = fields?.error?.type || "Invalid SIWE";
      return NextResponse.json({ error: reason }, { status: 400 });
    }

    const { address, chainId } = siweMessage;
    const jwt = await createSessionJwt({ address, chainId });

    const res = NextResponse.json({ ok: true, address, chainId });
    res.cookies.set(SESSION_COOKIE, jwt, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    // Invalidate used nonce
    res.cookies.set("siwe-nonce", "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
    return res;
  } catch (err) {
    const msg = err?.message || err?.toString?.() || "Bad Request";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}


