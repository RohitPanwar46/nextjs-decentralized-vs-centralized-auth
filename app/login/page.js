"use client";

import { useEffect, useState, useCallback } from "react";
import { checksumAddress } from "viem";
import { useSession, signIn as nextAuthSignIn, signOut as nextAuthSignOut } from "next-auth/react";
import Link from "next/link";

export default function LoginPage() {
  const { data: session } = useSession();
  const [address, setAddress] = useState("");
  const [chainId, setChainId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasProvider, setHasProvider] = useState(false);

  function shorten(addr) {
    if (!addr) return "";
    return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
  }

  const fetchMe = useCallback(async () => {
    setError("");
    try {
      const res = await fetch("/api/siwe/me");
      const data = await res.json();
      if (data.authenticated) {
        setAddress(data.address);
        setChainId(data.chainId ?? null);
      } else {
        setAddress("");
        setChainId(null);
      }
    } catch (e) {
      setAddress("");
      setChainId(null);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setHasProvider(!!window.ethereum);
    }
  }, []);

  async function signInWithEthereum() {
    setLoading(true);
    setError("");
    try {
      if (!window.ethereum) {
        throw new Error("No wallet found. Install MetaMask or a compatible wallet.");
      }
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      const userAddress = checksumAddress(accounts[0]);

      const nonceRes = await fetch("/api/siwe/nonce");
      const { nonce } = await nonceRes.json();

      const domain = window.location.host;
      const origin = window.location.origin;
      const statement = "Sign-In with Ethereum to the app.";
      const chainHex = await window.ethereum.request({ method: "eth_chainId" });
      const chainNum = parseInt(chainHex, 16);

      const message = `${domain} wants you to sign in with your Ethereum account:\n${userAddress}\n\n${statement}\n\nURI: ${origin}\nVersion: 1\nChain ID: ${chainNum}\nNonce: ${nonce}\nIssued At: ${new Date().toISOString()}`;

      const signature = await window.ethereum.request({
        method: "personal_sign",
        params: [message, userAddress],
      });

      const verifyRes = await fetch("/api/siwe/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, signature }),
      });
      if (!verifyRes.ok) {
        const data = await verifyRes.json().catch(() => ({}));
        throw new Error(data.error || "Verification failed");
      }
      await fetchMe();
    } catch (e) {
      setError(e.message || "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    setLoading(true);
    setError("");
    try {
      await fetch("/api/siwe/logout", { method: "POST" });
      await fetchMe();
    } catch (e) {
      setError("Failed to logout");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-950 via-slate-900 to-black text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md shadow-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-semibold">Sign In</h1>
            <div className="text-xs text-slate-400">Choose a method</div>
          </div>
          {address || session ? (
            <div className="space-y-4">
              <div className="rounded-lg bg-white/5 border border-white/10 p-4">
                <div className="text-xs text-slate-400 mb-1">Signed in as</div>
                <div className="font-mono text-lg">{address ? shorten(address) : session?.user?.email}</div>
                {address && chainId !== null && (
                  <div className="mt-2 text-xs text-slate-400">Chain ID: {chainId}</div>
                )}
              </div>
              <Link href="/protected" className="w-full inline-flex items-center justify-center px-4 py-2 rounded-lg bg-blue-500/90 hover:bg-blue-500 transition-colors">Go to protected page</Link>
              {address ? (
                <button onClick={logout} disabled={loading} className="w-full inline-flex items-center justify-center px-4 py-2 rounded-lg bg-red-500/90 hover:bg-red-500 disabled:opacity-60 disabled:cursor-not-allowed transition-colors">{loading ? "Signing out…" : "Sign out (SIWE)"}</button>
              ) : (
                <button onClick={() => nextAuthSignOut()} className="w-full inline-flex items-center justify-center px-4 py-2 rounded-lg bg-red-500/90 hover:bg-red-500 transition-colors">Sign out (Google)</button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <button onClick={signInWithEthereum} disabled={loading || !hasProvider} className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-500/90 hover:bg-emerald-500 disabled:opacity-60 disabled:cursor-not-allowed transition-colors">{loading ? <span>Connecting…</span> : <span>Sign-In with Ethereum</span>}</button>
              <button onClick={() => nextAuthSignIn("google")} className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white text-black hover:bg-white/90 transition-colors">Continue with Google</button>
              {!hasProvider && (
                <a href="https://metamask.io/download/" target="_blank" rel="noreferrer" className="block w-full text-center px-4 py-2 rounded-lg border border-white/10 hover:bg-white/5 transition-colors">Install MetaMask</a>
              )}
            </div>
          )}
          {error && <div className="mt-4 text-sm rounded-lg border border-red-500/30 bg-red-500/10 text-red-200 p-3">{error}</div>}
        </div>
        <div className="text-center mt-4 text-xs text-slate-400">No gas fees. Message signing only.</div>
      </div>
    </div>
  );
}


