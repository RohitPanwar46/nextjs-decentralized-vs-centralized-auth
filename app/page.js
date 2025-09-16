"use client";

import { useEffect, useState, useCallback } from "react";
import { checksumAddress } from "viem";
import { useSession, signIn as nextAuthSignIn, signOut as nextAuthSignOut } from "next-auth/react";

export default function Home() {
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

      // Use EIP-4361 canonical message formatting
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
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-950 via-slate-900 to-black text-slate-100 p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Auth Showcase</h1>
          <a href="/login" className="px-4 py-2 rounded-lg bg-white text-black hover:bg-white/90 transition-colors">Login</a>
        </header>

        <section className="grid md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-6 space-y-3">
            <div className="text-sm text-slate-400">Decentralized</div>
            <h2 className="text-xl font-semibold">Sign-In with Ethereum (SIWE)</h2>
            <p className="text-slate-300 text-sm">Authenticate by signing a message with your wallet. No passwords. Ownership of your private key proves identity.</p>
            <ul className="list-disc list-inside text-sm text-slate-300 space-y-1">
              <li>No custodial accounts</li>
              <li>Works across dapps</li>
              <li>Session stored as httpOnly JWT</li>
            </ul>
            <a href="/login" className="inline-flex items-center justify-center px-3 py-2 rounded-lg bg-emerald-500/90 hover:bg-emerald-500 transition-colors w-max">Try SIWE</a>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-6 space-y-3">
            <div className="text-sm text-slate-400">Centralized</div>
            <h2 className="text-xl font-semibold">Google Sign-In (NextAuth)</h2>
            <p className="text-slate-300 text-sm">Authenticate via Google OAuth. Familiar UX, recovery tools, and ecosystem integrations.</p>
            <ul className="list-disc list-inside text-sm text-slate-300 space-y-1">
              <li>Passwordless OAuth flow</li>
              <li>Managed accounts</li>
              <li>Session managed by NextAuth</li>
            </ul>
            <a href="/login" className="inline-flex items-center justify-center px-3 py-2 rounded-lg bg-white text-black hover:bg-white/90 transition-colors w-max">Try Google</a>
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-6">
          <h3 className="text-lg font-semibold mb-2">Key Differences</h3>
          <div className="grid md:grid-cols-2 gap-4 text-sm text-slate-300">
            <div>
              <div className="font-medium text-slate-200 mb-1">SIWE</div>
              <ul className="list-disc list-inside space-y-1">
                <li>User controls private key</li>
                <li>No email required</li>
                <li>Portable identity across apps</li>
              </ul>
            </div>
            <div>
              <div className="font-medium text-slate-200 mb-1">Google</div>
              <ul className="list-disc list-inside space-y-1">
                <li>Easy onboarding</li>
                <li>Account recovery via Google</li>
                <li>Centralized trust in Google</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
