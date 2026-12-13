"use client";

import React, { useState, useRef, useEffect } from "react";
import { X, Send, Square, RotateCcw, AlertTriangle, FileText } from "lucide-react";
import { useAuthRole } from "../../context/AuthRoleContext";

const GROUNDED_ANSWERS = {
  executive: {
    text: "Executive Q4 Summary: Total revenue stands at ₹4.82 Cr (+14.2%), while Open Payables dropped 4.1% to ₹68.40 L. Immediate attention is needed on SKU-409 Copper Rotor (38 units remaining) and PO-8843 (₹15,40,000 awaiting approval).",
    sources: ["GL-Summary-Q4", "PO-8843", "STK-9012"],
  },
  finance: {
    text: "Finance Ledger Check: JE-2026-101 (₹12,45,000) is posted. JE-2026-102 (₹3,18,500 GST Input Tax Credit reconciliation) is pending Finance Officer sign-off before monthly filing.",
    sources: ["JE-2026-101", "JE-2026-102", "INV-2026-449"],
  },
  procurement: {
    text: "Procurement Status: PO-8841 (₹8,60,000) is awaiting warehouse GRN verification. PO-8843 (₹15,40,000 for CNC Copper Coils) requires Department Manager approval.",
    sources: ["PO-8841", "PO-8843", "VND-104"],
  },
  inventory: {
    text: "Warehouse Alert: SKU-409 Copper Rotor Assembly has fallen below safety stock (38 units at Pune Chakan Hub). GRN-5510 (420 units) is verified and ready for put-away.",
    sources: ["STK-9012", "GRN-5510", "MOV-3318"],
  },
  sales: {
    text: "Sales Pipeline: SO-7712 (₹44,00,000) is dispatched. SO-7714 (₹62,00,000 Pune Automation OEM Annual Contract) is currently in Draft Quote stage.",
    sources: ["SO-7712", "SO-7713", "SO-7714"],
  },
  vendors: {
    text: "Vendor Compliance: Bharat Steel (VND-104) maintains 98.2% SLA. Deccan Precision Castings (VND-127) is marked Under Audit due to an 86.0% SLA score.",
    sources: ["VND-104", "VND-127"],
  },
};

export default function ErpCopilotDrawer({
  isOpen,
  onClose,
  prefillPrompt,
  onClearPrefill,
  aiAvailable,
}) {
  const { currentRole, activeModule } = useAuthRole();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hello! I am your EnterpriseX Copilot. Ask me about ledger reconciliations, pending PO approvals, low-stock alerts, or sales orders.",
      sources: ["EnterpriseX-KB"],
    },
  ]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const timerRef = useRef(null);

  useEffect(() => {
    if (prefillPrompt) {
      setInput(prefillPrompt);
      onClearPrefill();
    }
  }, [prefillPrompt, onClearPrefill]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const stopGeneration = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsStreaming(false);
  };

  const handleSend = (e) => {
    e.preventDefault();
    const prompt = input.trim();
    if (!prompt || isStreaming) return;

    setErrorMsg("");
    const userMsg = { id: `u-${Date.now()}`, role: "user", content: prompt };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    if (!aiAvailable) {
      setErrorMsg(
        "AI Assistant provider is currently offline. Standard ERP workflows remain fully operational."
      );
      return;
    }

    const grounded = GROUNDED_ANSWERS[activeModule] || GROUNDED_ANSWERS.executive;
    const fullText = `[Role: ${currentRole.label}] ${grounded.text}`;
    const assistantId = `a-${Date.now()}`;

    setMessages((prev) => [
      ...prev,
      { id: assistantId, role: "assistant", content: "", sources: grounded.sources },
    ]);
    setIsStreaming(true);

    let index = 0;
    timerRef.current = setInterval(() => {
      index += 6;
      const slice = fullText.slice(0, index);
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, content: slice } : m))
      );
      if (index >= fullText.length) {
        stopGeneration();
      }
    }, 25);
  };

  return (
    <div
      role="dialog"
      aria-label="EnterpriseX AI Copilot"
      className="fixed inset-y-0 right-0 w-full max-w-md bg-white border-l border-slate-200 shadow-2xl z-50 flex flex-col"
    >
      <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
        <div>
          <h3 className="text-sm font-bold">EnterpriseX AI Copilot</h3>
          <p className="text-[11px] text-slate-300">
            Context: {activeModule.toUpperCase()} | {currentRole.label}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              stopGeneration();
              setMessages((prev) => prev.slice(0, 1));
              setErrorMsg("");
            }}
            className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
            title="Reset conversation"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
            aria-label="Close Copilot"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`p-3 rounded-xl text-xs leading-relaxed ${
              msg.role === "user"
                ? "bg-indigo-600 text-white ml-8"
                : "bg-white border border-slate-200 text-slate-800 mr-4 shadow-sm"
            }`}
          >
            <p>{msg.content || "Analyzing ERP records..."}</p>
            {msg.sources && msg.sources.length > 0 && (
              <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                {msg.sources.map((src) => (
                  <span
                    key={src}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono"
                  >
                    <FileText className="w-2.5 h-2.5" />
                    {src}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className="p-3 border-t border-slate-200 bg-white flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about POs, invoices, stock..."
          className="flex-1 text-xs border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        {isStreaming ? (
          <button
            type="button"
            onClick={stopGeneration}
            className="px-3 py-2 rounded-lg bg-rose-600 text-white text-xs font-medium inline-flex items-center gap-1"
          >
            <Square className="w-3.5 h-3.5" /> Stop
          </button>
        ) : (
          <button
            type="submit"
            className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium inline-flex items-center gap-1"
          >
            <Send className="w-3.5 h-3.5" /> Send
          </button>
        )}
      </form>
    </div>
  );
}