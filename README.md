## Decentralized vs Centralized Auth (Next.js 15)

This app demonstrates two auth systems side-by-side:

- SIWE (Sign-In with Ethereum) using `siwe` + httpOnly JWT cookie
- Google OAuth using `next-auth`

Pages:
- `/` Overview of both methods and differences
- `/login` Choose SIWE or Google to sign in
- `/protected` Example protected page (requires SIWE or Google session)

### Tech
- Next.js App Router
- SIWE (`siwe`), JWT (`jose`)
- NextAuth (Google provider)
- Middleware guard for protected routes

---

## Quick start

1) Install deps
```bash
npm i
```

2) Create `.env.local` from `.env.example` and fill in values

3) Dev server
```bash
npm run dev
```
Open http://localhost:3000

---

## Environment variables

Copy `.env.example` → `.env.local` and set:
- `JWT_SECRET`: long random string for SIWE session JWT
- `NEXTAUTH_SECRET`: long random string for NextAuth
- `NEXTAUTH_URL`: `http://localhost:3000` (dev) or your prod URL
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`: from Google Cloud Console

Google Console setup (OAuth 2.0 Client → Web application):
- Authorized JavaScript origin: `http://localhost:3000`
- Authorized redirect URI: `http://localhost:3000/api/auth/callback/google`

For production, add your domain versions:
- Origin: `https://your-domain.com`
- Redirect: `https://your-domain.com/api/auth/callback/google`

---

## How it works

SIWE flow:
1. Client requests `/api/siwe/nonce` and stores a nonce cookie
2. Wallet signs EIP‑4361 message (domain, URI, chainId, nonce, issuedAt)
3. Server verifies signature + nonce + domain in `/api/siwe/verify`
4. Server issues httpOnly JWT cookie `siwe-session`

Google flow:
- NextAuth handles OAuth at `/api/auth/[...nextauth]` and stores a session token cookie

Route protection:
- `middleware.js` allows `/protected` when either `siwe-session` is valid or a NextAuth session cookie exists
- `app/protected/page.js` re-validates on the server

---

## Production notes
- Serve over HTTPS. Cookies are `secure` in production by default in this repo
- Set strong `JWT_SECRET` and `NEXTAUTH_SECRET`
- Optionally restrict SIWE to specific chain IDs and add rate limits on `/api/siwe/nonce` and `/api/siwe/verify`
- Consider a DB (Prisma adapter) for NextAuth if you need account linking/auditing

---

## Scripts
```bash
npm run dev   # start dev server
npm run build # build
npm run start # start production server
```
