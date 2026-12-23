"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Bot, Check, Copy, Key } from "lucide-react";

interface ApiSettingsTabProps {
  mcpToken: string;
  onRotateToken: () => void;
}

export function ApiSettingsTab({ mcpToken, onRotateToken }: ApiSettingsTabProps) {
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
      key="api-settings"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Key className="w-5 h-5 text-[#111B2E]" />
            <h2 className="text-base font-bold text-[#111B2E]">Personal MCP Token & API Setup</h2>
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
            {mcpToken || "Click 'Rotate Token' to generate a new sf_live_... token"}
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
