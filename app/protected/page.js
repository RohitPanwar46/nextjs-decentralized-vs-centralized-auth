import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifySessionJwt, SESSION_COOKIE } from "@/lib/jwt";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import Link from "next/link";

export default async function ProtectedPage() {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  let payload = null;
  let nextAuthSession = null;
  if (token) {
    try {
      payload = await verifySessionJwt(token);
    } catch {}
  }
  if (!payload) {
    nextAuthSession = await getServerSession(authOptions);
  }
  if (!payload && !nextAuthSession) {
    redirect("/");
  }
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-950 via-slate-900 to-black text-slate-100 p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Protected Area</h1>
          <Link href="/" className="px-3 py-2 rounded-lg border border-white/10 hover:bg-white/5 transition-colors">Home</Link>
        </header>
        <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md shadow-2xl p-6">
          <div className="text-sm text-slate-300 mb-2">You are signed in with</div>
          <div className="font-mono break-all text-lg">{payload ? payload.address : nextAuthSession?.user?.email}</div>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="text-slate-200 font-medium mb-2">Session Details</div>
            <div className="text-xs text-slate-300 space-y-1">
              {payload ? (
                <>
                  <div>Type: SIWE</div>
                  <div>Address: {payload.address}</div>
                  <div>Chain ID: {payload.chainId}</div>
                </>
              ) : (
                <>
                  <div>Type: Google</div>
                  <div>Email: {nextAuthSession?.user?.email}</div>
                  <div>Name: {nextAuthSession?.user?.name || "-"}</div>
                </>
              )}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="text-slate-200 font-medium mb-2">Actions</div>
            <div className="flex gap-3">
              <Link href="/login" className="px-3 py-2 rounded-lg bg-blue-500/90 hover:bg-blue-500 transition-colors">Switch account</Link>
              <Link href="/" className="px-3 py-2 rounded-lg bg-white text-black hover:bg-white/90 transition-colors">Go Home</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


