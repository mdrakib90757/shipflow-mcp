"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { User } from "lucide-react";
import { UserProfile } from "../types/shipflow";

interface ProfileTabProps {
  user: UserProfile;
  onUpdateUser: (user: UserProfile) => void;
  onDeleteAccount: () => void;
}

export function ProfileTab({ user, onUpdateUser, onDeleteAccount }: ProfileTabProps) {
  const [name, setName] = useState(user.name);
  const [shopName, setShopName] = useState(user.shopName);

  return (
    <motion.div
      key="profile"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25 }}
      className="max-w-xl space-y-6"
    >
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="flex items-center gap-3.5 pb-4 border-b border-slate-200">
          <div className="w-12 h-12 rounded-2xl bg-[#111B2E] text-white flex items-center justify-center text-base font-bold">
            {(user.name || "M").charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-base font-bold text-[#111B2E]">{user.name}</h2>
            <p className="text-xs text-slate-500">{user.shopName} · {user.email}</p>
          </div>
        </div>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-600">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Shop / Business Name</label>
            <input
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Email</label>
            <input
              type="email"
              value={user.email}
              disabled
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-100 text-sm text-slate-500"
            />
          </div>
          <div className="flex items-center justify-end pt-2">
            <button
              type="button"
              onClick={() => {
                onUpdateUser({ ...user, name: name.trim() || user.name, shopName: shopName.trim() || user.shopName });
              }}
              className="px-4 py-2 rounded-xl bg-[#111B2E] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              Save Profile
            </button>
          </div>
        </div>
      </div>

      <div className="bg-rose-50 rounded-2xl border border-rose-200 p-6 space-y-3">
        <h3 className="text-sm font-bold text-rose-900">Danger Zone</h3>
        <p className="text-xs text-rose-700">
          Deleting your account permanently removes your profile, courier keys, and MCP tokens.
        </p>
        <button
          type="button"
          onClick={onDeleteAccount}
          className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
        >
          Delete Account
        </button>
      </div>
    </motion.div>
  );
}
