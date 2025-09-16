import { SignJWT, jwtVerify } from "jose";

const SESSION_COOKIE = "siwe-session";

function getSecretKey() {
  const secret = process.env.JWT_SECRET || process.env.NEXT_PUBLIC_JWT_SECRET;
  if (!secret) {
    // Development fallback only. For production, require JWT_SECRET.
    return new TextEncoder().encode("dev-insecure-secret-change-me");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionJwt(payload, expiresInSeconds = 60 * 60 * 24 * 7) {
  const now = Math.floor(Date.now() / 1000);
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt(now)
    .setExpirationTime(now + expiresInSeconds)
    .sign(getSecretKey());
}

export async function verifySessionJwt(token) {
  const { payload } = await jwtVerify(token, getSecretKey());
  return payload;
}

export { SESSION_COOKIE };


