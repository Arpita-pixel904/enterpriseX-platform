"use client";

import React from "react";
import { ArrowUpRight, Layers, AlertTriangle, CheckCircle2 } from "lucide-react";
import { ERP_MODULES, canAccessModule } from "../../data/erpMockData";
import { useAuthRole } from "../../context/AuthRoleContext";

export default function DashboardOverview({ onPrefillCopilot }) {
  const { currentRole, setActiveModule } = useAuthRole();
  const execModule = ERP_MODULES.find((m) => m.id === "executive");

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Executive Control Tower</h2>
          <p className="text-sm text-slate-500">
            Unified telemetry across Finance, Procurement, Inventory, and Sales for{" "}
            <span className="font-medium text-slate-700">{currentRole.label}</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onPrefillCopilot("Summarize cross-module anomalies and pending approvals for FY 2026-27 Q4.")
          }
          className="self-start sm:self-auto text-xs font-medium px-3 py-2 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition"
        >
          Ask AI for Executive Brief
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {execModule.metrics.map((metric) => (
          <div
            key={metric.label}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm"
          >
            <p className="text-xs font-medium text-slate-500">{metric.label}</p>
            <div className="mt-2 flex items-baseline justify-between">
              <p className="text-2xl font-bold text-slate-900">{metric.value}</p>
              <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                {metric.delta}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600" />
              Module Access Matrix ({currentRole.label})
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ERP_MODULES.filter((m) => m.id !== "executive").map((mod) => {
              const allowed = canAccessModule(currentRole.id, mod.id);
              return (
                <div
                  key={mod.id}
                  className={`p-3.5 rounded-lg border flex flex-col justify-between ${
                    allowed ? "border-slate-200 bg-slate-50/50" : "border-slate-100 bg-slate-50 opacity-60"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-slate-800">{mod.name}</h4>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded font-medium ${
                          allowed ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {allowed ? "Permitted" : "Restricted"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{mod.shortDesc}</p>
                  </div>
                  {allowed && (
                    <button
                      type="button"
                      onClick={() => setActiveModule(mod.id)}
                      className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
                    >
                      Open Workspace <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Operational Alerts</h3>
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Low Stock: SKU-409 Copper Rotor</p>
              <p className="text-amber-700 mt-0.5">38 units left at Pune Chakan Hub. Auto-PO draft ready.</p>
            </div>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">3-Way Match Verified</p>
              <p className="text-emerald-700 mt-0.5">PO-8839, GRN-5510, and Vendor Invoice reconciled.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}