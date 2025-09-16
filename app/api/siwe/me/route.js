import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySessionJwt, SESSION_COOKIE } from "@/lib/jwt";

export async function GET() {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) {
      return NextResponse.json({ authenticated: false });
    }
    const payload = await verifySessionJwt(token);
    return NextResponse.json({ authenticated: true, address: payload.address, chainId: payload.chainId });
  } catch (e) {
    return NextResponse.json({ authenticated: false });
  }
}


