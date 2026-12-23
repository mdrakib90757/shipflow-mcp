"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Bot, Check, Copy, Key, Layers, MessageSquare, PackageCheck } from "lucide-react";

interface OverviewTabProps {
  mcpToken: string;
  onRotateToken: () => void;
}

export function OverviewTab({ mcpToken, onRotateToken }: OverviewTabProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const [agentTab, setAgentTab] = useState<"opencode" | "vscode" | "cursor">("opencode");
  const apiBase = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8005").replace(/\/$/, "");
  const mcpUrl = `${apiBase}/mcp`;

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const tokenVal = mcpToken || "YOUR_SHIPFLOW_TOKEN";
  const configs: Record<"opencode" | "vscode" | "cursor", { file: string; code: string }> = {
    opencode: {
      file: "opencode.json",
      code: JSON.stringify(
        {
          $schema: "https://opencode.ai/config.json",
          mcp: {
            shipflow: {
              type: "remote",
              url: mcpUrl,
              headers: { Authorization: `Bearer ${tokenVal}` },
              enabled: true,
            },
          },
        },
        null,
        2
      ),
    },
    vscode: {
      file: ".vscode/mcp.json",
      code: JSON.stringify(
        {
          servers: {
            shipflow: {
              type: "http",
              url: mcpUrl,
              headers: { Authorization: `Bearer ${tokenVal}` },
            },
          },
        },
        null,
        2
      ),
    },
    cursor: {
      file: "mcp_config.json",
      code: JSON.stringify(
        {
          mcpServers: {
            shipflow: {
              httpUrl: mcpUrl,
              headers: { Authorization: `Bearer ${tokenVal}` },
            },
          },
        },
        null,
        2
      ),
    },
  };
  const activeConfig = configs[agentTab];

  return (
    <motion.div
      key="overview"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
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
            whileHover={{ y: -4 }}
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

      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Key className="w-5 h-5 text-[#111B2E]" />
            <h2 className="text-base font-bold text-[#111B2E]">Your Personal MCP Token</h2>
          </div>
          <button
            type="button"
            onClick={onRotateToken}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Rotate Token
          </button>
        </div>

        <div className="flex items-center gap-2">
          <code className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-mono truncate">
            {mcpToken}
          </code>
          <button
            type="button"
            onClick={() => copyText("token", mcpToken)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111B2E] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            {copied === "token" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied === "token" ? "Copied" : "Copy"}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "opencode", label: "OpenCode" },
            { id: "vscode", label: "VS Code / Copilot" },
            { id: "cursor", label: "Antigravity / Cursor / Claude" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setAgentTab(t.id as "opencode" | "vscode" | "cursor")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                agentTab === t.id ? "bg-[#111B2E] text-white" : "bg-white border border-slate-200 text-slate-600 hover:text-slate-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 bg-[#111B2E] text-slate-100 overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-900 flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-slate-300" />
              <span className="text-xs font-mono">{activeConfig.file}</span>
            </div>
            <button
              type="button"
              onClick={() => copyText("config", activeConfig.code)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white cursor-pointer"
            >
              {copied === "config" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied === "config" ? "Copied!" : "Copy Config"}
            </button>
          </div>
          <pre className="p-4 text-xs font-mono overflow-x-auto leading-relaxed">{activeConfig.code}</pre>
        </div>
      </div>
    </motion.div>
  );
}
