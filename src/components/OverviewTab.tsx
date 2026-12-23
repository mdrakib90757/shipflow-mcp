"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  Copy,
  Key,
  Layers,
  MessageSquare,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";

interface OverviewTabProps {
  keysCount: number;
  shopName: string;
  onGoToSettings: () => void;
}

const EXAMPLE_PROMPTS = [
  "Check my Steadfast COD balance using shipflow MCP.",
  "Book a parcel for Rakib Hasan, phone 01712345678, address Mirpur 12, Dhaka, COD 500.",
  "Track parcel SF-482910 and tell me the current delivery status.",
];

export function OverviewTab({ keysCount, shopName, onGoToSettings }: OverviewTabProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const copyPrompt = (idx: number, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  return (
    <motion.div
      key="overview"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#111B2E]">Welcome back, {shopName}</h2>
          <p className="text-xs text-slate-500">Your AI-powered courier automation command center</p>
        </div>
        <button
          type="button"
          onClick={onGoToSettings}
          className="px-4 py-2 rounded-xl bg-[#111B2E] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
        >
          Configure API & MCP
        </button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Connected Couriers", value: `${keysCount}`, icon: Truck },
          { label: "Active MCP Tools", value: "4", icon: Sparkles },
          { label: "Auth Protocols", value: "OAuth 2.1 + Key", icon: Key },
          { label: "Key Security", value: "Encrypted Vault", icon: ShieldCheck },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex items-center gap-3"
          >
            <div className="w-9 h-9 rounded-xl bg-[#111B2E] text-white flex items-center justify-center shrink-0">
              <stat.icon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-500 truncate">{stat.label}</p>
              <p className="text-sm font-bold text-[#111B2E] truncate">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Use Cases */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            icon: MessageSquare,
            title: "24/7 Chat-to-Order",
            desc: "Connect WhatsApp/Messenger AI bots to book parcels automatically even at 2 AM.",
          },
          {
            icon: Layers,
            title: "Multi-Courier & Bulk",
            desc: "Manage Steadfast, Pathao & RedX keys in one place and book 50+ orders in seconds.",
          },
          {
            icon: PackageCheck,
            title: "Instant Tracking & COD",
            desc: "Ask your AI assistant to track parcels or check COD balance without opening portals.",
          },
        ].map((card, i) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            whileHover={{ y: -3 }}
            className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2.5"
          >
            <div className="w-10 h-10 rounded-xl bg-[#111B2E] text-white flex items-center justify-center">
              <card.icon className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#111B2E]">{card.title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
          </motion.div>
        ))}
      </div>

      {/* Try These AI Prompts */}
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#111B2E]" />
          <h3 className="text-sm font-bold text-[#111B2E]">Try These Prompts in OpenCode / Cursor</h3>
        </div>
        <div className="space-y-2">
          {EXAMPLE_PROMPTS.map((prompt, idx) => (
            <div
              key={prompt}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200"
            >
              <span className="text-xs text-slate-700 font-medium">{prompt}</span>
              <button
                type="button"
                onClick={() => copyPrompt(idx, prompt)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-slate-700 shrink-0 cursor-pointer"
              >
                {copiedIdx === idx ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                {copiedIdx === idx ? "Copied" : "Copy"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
