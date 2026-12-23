"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { GoogleLogin } from "@react-oauth/google";
import { Truck } from "lucide-react";
import { UserProfile } from "../types/shipflow";

interface AuthCardProps {
  onLogin: (
    user: UserProfile,
    options?: { mode: "login" | "signup"; password?: string; googleIdToken?: string }
  ) => void;
  onError: (msg: string) => void;
  loading?: boolean;
}

export function AuthCard({ onLogin, onError, loading = false }: AuthCardProps) {
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authConfirmPassword, setAuthConfirmPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authShop, setAuthShop] = useState("");

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    const email = authEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      onError("Please enter a valid email address.");
      return;
    }
    if (!authPassword || authPassword.length < 6) {
      onError("Password must be at least 6 characters.");
      return;
    }
    if (authMode === "signup" && !authName.trim()) {
      onError("Please enter your full name.");
      return;
    }
    if (authMode === "signup" && authPassword !== authConfirmPassword) {
      onError("Passwords do not match.");
      return;
    }
    onLogin(
      {
        name: authName.trim() || "Merchant",
        shopName: authShop.trim() || "My E-Commerce Shop",
        email,
      },
      { mode: authMode, password: authPassword }
    );
  };

  const handleGoogleSSO = () => {
    onLogin({
      name: "Md Rakib Sordar",
      shopName: "Shokher Items",
      email: "mdrakibsordar130@gmail.com",
    });
  };

  return (
    <div
      className="min-h-screen bg-[#0B1324] flex items-center justify-center p-4 relative overflow-hidden"
      style={{
        backgroundImage: "radial-gradient(rgba(142, 148, 155, 0.22) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      <div className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-slate-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-slate-400/10 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200/80 p-8 space-y-6"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#111B2E] text-white flex items-center justify-center shadow-lg shadow-slate-900/20">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#111B2E] tracking-tight">ShipFlow MCP</h1>
            <p className="text-xs text-slate-500">Multi-Courier AI Automation Platform</p>
          </div>
        </div>

        <div className="grid grid-cols-2 bg-[#E5E7EB] p-1 rounded-xl">
          {(["login", "signup"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setAuthMode(m)}
              className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                authMode === m ? "bg-[#111B2E] text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {m === "login" ? "Sign In" : "Create Account"}
            </button>
          ))}
        </div>

        <form onSubmit={handleAuth} noValidate className="space-y-3">
          <AnimatePresence mode="wait">
            {authMode === "signup" && (
              <motion.div
                key="signup-fields"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-3 p-0.5"
              >
                <input
                  type="text"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-500"
                />
                <input
                  type="text"
                  value={authShop}
                  onChange={(e) => setAuthShop(e.target.value)}
                  placeholder="Business / Shop Name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-500"
                />
              </motion.div>
            )}
          </AnimatePresence>

          <input
            type="email"
            value={authEmail}
            onChange={(e) => setAuthEmail(e.target.value)}
            placeholder="merchant@example.com"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-500"
          />
          <input
            type="password"
            value={authPassword}
            onChange={(e) => setAuthPassword(e.target.value)}
            placeholder="Password (min 6 chars)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-500"
          />
          {authMode === "signup" && (
            <input
              type="password"
              value={authConfirmPassword}
              onChange={(e) => setAuthConfirmPassword(e.target.value)}
              placeholder="Confirm Password"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-500"
            />
          )}
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#111B2E] text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 shadow-md shadow-slate-900/20 transition cursor-pointer"
          >
            {loading ? "Signing in..." : authMode === "login" ? "Sign In" : "Create Merchant Account"}
          </motion.button>
        </form>

        <div className="relative flex items-center justify-center">
          <span className="border-t border-slate-200 w-full" />
          <span className="bg-white px-3 text-[11px] text-slate-500 uppercase font-medium">OR</span>
          <span className="border-t border-slate-200 w-full" />
        </div>

        <div className="flex justify-center">
          <GoogleLogin
            onSuccess={(resp) => {
              if (resp.credential) {
                onLogin({ name: "", shopName: "", email: "" }, { mode: "login", googleIdToken: resp.credential });
              }
            }}
            onError={() => onError("Google sign-in failed. Please try again.")}
            width="360"
            text="continue_with"
            shape="pill"
          />
        </div>
      </motion.div>
    </div>
  );
}
