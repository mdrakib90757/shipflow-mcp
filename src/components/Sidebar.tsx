"use client";

import { Home, Key, LogOut, Settings, Truck, User } from "lucide-react";
import { UserProfile } from "../types/shipflow";

interface SidebarProps {
  user: UserProfile;
  keysCount: number;
  activeTab: "overview" | "keys" | "settings" | "profile";
  onSelectTab: (tab: "overview" | "keys" | "settings" | "profile") => void;
  onLogout: () => void;
}

export function Sidebar({ user, keysCount, activeTab, onSelectTab, onLogout }: SidebarProps) {
  return (
    <aside className="w-full md:w-64 bg-[#111B2E] text-slate-100 rounded-2xl shadow-xl flex flex-col justify-between shrink-0 md:min-h-[calc(100vh-1.5rem)]">
      <div className="p-5 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-700/60 border border-slate-600/50 text-white flex items-center justify-center">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white leading-tight">ShipFlow MCP</h1>
            <p className="text-[11px] text-slate-400 truncate max-w-[140px]">{user.shopName}</p>
          </div>
        </div>

        <nav className="space-y-1.5">
          {[
            { id: "overview", label: "Home", icon: Home },
            { id: "keys", label: `Courier Keys (${keysCount})`, icon: Key },
            { id: "settings", label: "API & MCP Setup", icon: Settings },
            { id: "profile", label: "Profile & Account", icon: User },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id as "overview" | "keys" | "settings" | "profile")}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-[#8E949B]/25 text-white border border-slate-500/40"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-800/80 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-white truncate">{user.name}</p>
          <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          title="Logout"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
