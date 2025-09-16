import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { generateNonce } from "siwe";

export async function GET() {
  const nonce = generateNonce();
  const cookieStore = cookies();
  cookieStore.set("siwe-nonce", nonce, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 10,
  });
  return NextResponse.json({ nonce });
}


