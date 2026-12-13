"use client";

import React from "react";
import { Sparkles, ShieldCheck } from "lucide-react";
import { ROLES } from "../../data/erpMockData";
import { useAuthRole } from "../../context/AuthRoleContext";

export default function Topbar({ onOpenCopilot, aiAvailable, onToggleAiService }) {
  const { currentRole, switchRole } = useAuthRole();

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
          <ShieldCheck className="w-3.5 h-3.5" />
          RBAC Session Active
        </span>
        <span className="text-xs text-slate-500 hidden sm:inline">
          Period: FY 2026-27 (Q4)
        </span>
      </div>

      <div className="flex items-center gap-3">
        <label className="text-xs text-slate-600 flex items-center gap-2">
          <span className="hidden md:inline font-medium">Role:</span>
          <select
            aria-label="Switch ERP Role"
            value={currentRole.id}
            onChange={(e) => switchRole(e.target.value)}
            className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {ROLES.map((role) => (
              <option key={role.id} value={role.id}>
                {role.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={onToggleAiService}
          className={`text-xs px-2.5 py-1.5 rounded-lg border font-medium transition ${
            aiAvailable
              ? "border-slate-200 text-slate-600 hover:bg-slate-100"
              : "border-amber-300 bg-amber-50 text-amber-800"
          }`}
          title="Simulate AI backend availability for resilience verification"
        >
          AI: {aiAvailable ? "Online" : "Fallback Mode"}
        </button>

        <button
          type="button"
          onClick={onOpenCopilot}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium shadow-sm transition"
        >
          <Sparkles className="w-3.5 h-3.5" />
          ERP Copilot
        </button>
      </div>
    </header>
  );
}