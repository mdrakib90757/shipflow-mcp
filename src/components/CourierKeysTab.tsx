"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Edit3, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { CourierKey, CourierType } from "../types/shipflow";

interface CourierKeysTabProps {
  keys: CourierKey[];
  onSaveKey: (key: Omit<CourierKey, "id">, editingId: string | null) => void;
  onDeleteKey: (id: string) => void;
  onError: (msg: string) => void;
}

export function CourierKeysTab({ keys, onSaveKey, onDeleteKey, onError }: CourierKeysTabProps) {
  const [courier, setCourier] = useState<CourierType>("steadfast");
  const [label, setLabel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) {
      onError("Please enter a key/courier name.");
      return;
    }
    if (!apiKey.trim()) {
      onError("Please enter your Api-Key.");
      return;
    }
    if (!secretKey.trim()) {
      onError("Please enter your Secret-Key.");
      return;
    }
    onSaveKey({ courier, label: label.trim(), apiKey: apiKey.trim(), secretKey: secretKey.trim() }, editingId);
    setEditingId(null);
    setLabel("");
    setApiKey("");
    setSecretKey("");
  };

  const startEdit = (k: CourierKey) => {
    setEditingId(k.id);
    setCourier(k.courier);
    setLabel(k.label);
    setApiKey(k.apiKey);
    setSecretKey(k.secretKey);
  };

  return (
    <motion.div
      key="keys"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <form onSubmit={handleSubmit} noValidate className="bg-slate-50 rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#111B2E]" />
            <h2 className="text-base font-bold text-[#111B2E]">
              {editingId ? "Update Courier Key" : "Add New Courier Key"}
            </h2>
          </div>
          <div className="flex flex-wrap gap-1 bg-[#E5E7EB] p-1 rounded-xl">
            {(["steadfast", "pathao", "redx", "paperfly", "ecourier", "custom"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCourier(c)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize cursor-pointer transition ${
                  courier === c ? "bg-[#111B2E] text-white shadow-sm" : "text-slate-600"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            autoComplete="off"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Key / Courier Name"
            className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-500"
          />
          <input
            type="text"
            autoComplete="off"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Api-Key"
            className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-500"
          />
          <input
            type="password"
            autoComplete="new-password"
            value={secretKey}
            onChange={(e) => setSecretKey(e.target.value)}
            placeholder="Secret-Key"
            className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-500"
          />
        </div>

        <div className="flex justify-end gap-2">
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setApiKey("");
                setSecretKey("");
              }}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#111B2E] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {editingId ? "Update Key" : "Add Courier Key"}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <AnimatePresence>
          {keys.map((k) => (
            <motion.div
              key={k.id}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-slate-50 rounded-2xl border border-slate-200 p-5 flex items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-[#111B2E] text-white">
                  {k.courier}
                </span>
                <h3 className="text-sm font-bold text-[#111B2E]">{k.label}</h3>
                <p className="text-xs font-mono text-slate-500">Key: {k.apiKey.slice(0, 10)}••••</p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => startEdit(k)}
                  className="p-2 rounded-lg text-slate-500 hover:bg-white hover:text-[#111B2E] cursor-pointer"
                  title="Edit key"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteKey(k.id)}
                  className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  title="Delete key"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
