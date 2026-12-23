"use client";

import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { AuthCard } from "../components/AuthCard";
import { CourierKeysTab } from "../components/CourierKeysTab";
import { OverviewTab } from "../components/OverviewTab";
import { ProfileTab } from "../components/ProfileTab";
import { Sidebar } from "../components/Sidebar";
import { ToastContainer, ToastMessage } from "../components/Toast";
import { CourierKey, UserProfile } from "../types/shipflow";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8005").replace(/\/$/, "");
const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  "127665582751-lk7j77n99f704er02shtisvfr5viv76q.apps.googleusercontent.com";

export default function ShipFlowApp() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "keys" | "profile">("overview");
  const [mcpToken, setMcpToken] = useState("");
  const [keys, setKeys] = useState<CourierKey[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const rawUser = localStorage.getItem("sf_user");
    const access = localStorage.getItem("sf_access_token");
    if (rawUser && access) {
      try {
        const parsed = JSON.parse(rawUser) as UserProfile;
        setUser(parsed);
        if (parsed.id) {
          fetch(`${API_URL}/keys/${parsed.id}`)
            .then((r) => (r.ok ? r.json() : []))
            .then(setKeys)
            .catch(() => {});
        }
      } catch {
        localStorage.removeItem("sf_user");
      }
    }
  }, []);

  const showToast = (type: "success" | "error", text: string) => {
    const id = Date.now().toString() + Math.random().toString(36).slice(2, 6);
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  };

  const handleLogin = async (
    profile: UserProfile,
    options?: { mode: "login" | "signup"; password?: string; googleIdToken?: string }
  ) => {
    try {
      const endpoint = options?.googleIdToken
        ? `${API_URL}/auth/google`
        : options?.mode === "signup"
        ? `${API_URL}/auth/register`
        : `${API_URL}/auth/login`;
      const body = options?.googleIdToken
        ? { id_token: options.googleIdToken }
        : {
            email: profile.email,
            password: options?.password,
            name: profile.name,
            shop_name: profile.shopName,
          };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.detail || "Authentication failed.");
        return;
      }
      if (data.access_token) localStorage.setItem("sf_access_token", data.access_token);
      if (data.refresh_token) localStorage.setItem("sf_refresh_token", data.refresh_token);
      const loggedUser: UserProfile = {
        id: data.id,
        name: data.name,
        shopName: data.shop_name,
        email: data.email,
      };
      localStorage.setItem("sf_user", JSON.stringify(loggedUser));
      setUser(loggedUser);
      showToast("success", `Welcome, ${data.name}!`);
      const keysRes = await fetch(`${API_URL}/keys/${data.id}`);
      if (keysRes.ok) {
        setKeys(await keysRes.json());
      }
    } catch {
      showToast("error", "Cannot reach backend server (http://localhost:8005).");
    }
  };

  const handleSaveKey = async (keyData: Omit<CourierKey, "id">, editingId: string | null) => {
    if (user?.id) {
      if (editingId) {
        await fetch(`${API_URL}/keys/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: user.id,
            courier: keyData.courier,
            label: keyData.label,
            api_key: keyData.apiKey,
            secret_key: keyData.secretKey,
          }),
        });
        setKeys((prev) => prev.map((k) => (k.id === editingId ? { ...keyData, id: editingId } : k)));
      } else {
        const res = await fetch(`${API_URL}/keys`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: user.id,
            courier: keyData.courier,
            label: keyData.label,
            api_key: keyData.apiKey,
            secret_key: keyData.secretKey,
          }),
        });
        if (res.ok) {
          const created = await res.json();
          setKeys((prev) => [created, ...prev]);
        }
      }
      return;
    }

    if (editingId) {
      setKeys((prev) => prev.map((k) => (k.id === editingId ? { ...keyData, id: editingId } : k)));
    } else {
      setKeys((prev) => [{ ...keyData, id: Date.now().toString() }, ...prev]);
    }
  };

  const handleDeleteKey = async (id: string) => {
    if (user?.id) {
      await fetch(`${API_URL}/keys/${id}`, { method: "DELETE" });
    }
    setKeys((prev) => prev.filter((k) => k.id !== id));
  };

  const handleRotateToken = async () => {
    if (user?.id) {
      const res = await fetch(`${API_URL}/tokens/${user.id}`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setMcpToken(data.token);
        return;
      }
    }
    setMcpToken(`sf_live_${Math.random().toString(36).substring(2, 14)}`);
  };

  const handleUpdateUser = async (updated: UserProfile) => {
    setUser(updated);
    localStorage.setItem("sf_user", JSON.stringify(updated));
    if (updated.id) {
      await fetch(`${API_URL}/profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: updated.id,
          name: updated.name,
          shop_name: updated.shopName,
        }),
      });
    }
    showToast("success", "Profile updated!");
  };

  const clearSession = () => {
    localStorage.removeItem("sf_user");
    localStorage.removeItem("sf_access_token");
    localStorage.removeItem("sf_refresh_token");
    setUser(null);
    setKeys([]);
  };

  const handleDeleteAccount = async () => {
    if (user?.id) {
      await fetch(`${API_URL}/profile/${user.id}`, { method: "DELETE" });
    }
    clearSession();
  };

  if (!user) {
    return (
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
        <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
        <AuthCard onLogin={handleLogin} onError={(msg) => showToast("error", msg)} />
      </GoogleOAuthProvider>
    );
  }

  return (
    <div className="min-h-screen bg-[#E5E7EB] text-[#111B2E] p-2.5 md:p-3 flex flex-col md:flex-row gap-3">
      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
      <Sidebar
        user={user}
        keysCount={keys.length}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={clearSession}
      />

      <main className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-300/70 p-4 md:p-5 min-w-0">
        <AnimatePresence mode="wait">
          {activeTab === "overview" && (
            <OverviewTab mcpToken={mcpToken} onRotateToken={handleRotateToken} />
          )}
          {activeTab === "keys" && (
            <CourierKeysTab
              keys={keys}
              onSaveKey={handleSaveKey}
              onDeleteKey={handleDeleteKey}
              onError={(msg) => showToast("error", msg)}
            />
          )}
          {activeTab === "profile" && (
            <ProfileTab
              user={user}
              onUpdateUser={handleUpdateUser}
              onDeleteAccount={handleDeleteAccount}
            />
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
