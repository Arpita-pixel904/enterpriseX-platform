"use client";

import React, { useState } from "react";
import { PlusCircle, Sparkles, AlertCircle, CheckCircle } from "lucide-react";
import { ERP_MODULES, canAccessModule } from "../../data/erpMockData";
import { useAuthRole } from "../../context/AuthRoleContext";

export default function ModuleWorkspace({ moduleId, onPrefillCopilot }) {
  const { currentRole } = useAuthRole();
  const mod = ERP_MODULES.find((m) => m.id === moduleId);

  const [recordsByModule, setRecordsByModule] = useState(() => {
    const initial = {};
    ERP_MODULES.forEach((m) => {
      initial[m.id] = m.records || [];
    });
    return initial;
  });

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  if (!mod) return null;

  if (!canAccessModule(currentRole.id, mod.id)) {
    return (
      <div className="bg-white border border-rose-200 rounded-xl p-6 text-center max-w-lg mx-auto mt-10">
        <AlertCircle className="w-8 h-8 text-rose-600 mx-auto mb-2" />
        <h3 className="text-base font-bold text-slate-900">Access Restricted</h3>
        <p className="text-sm text-slate-600 mt-1">
          Role <span className="font-semibold">{currentRole.label}</span> does not have permission to access{" "}
          <span className="font-semibold">{mod.name}</span>.
        </p>
      </div>
    );
  }

  const records = recordsByModule[mod.id] || [];

  const handleCreateRecord = (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    const cleanTitle = title.trim();
    const cleanAmount = amount.trim();

    if (cleanTitle.length < 4) {
      setFormError("Description must be at least 4 characters long.");
      return;
    }
    if (!cleanAmount) {
      setFormError("Amount or quantity is required.");
      return;
    }

    const newItem = {
      id: `${mod.id.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`,
      title: cleanTitle,
      amount: cleanAmount,
      status: "Draft Submitted",
      date: "2026-12-13",
    };

    setRecordsByModule((prev) => ({
      ...prev,
      [mod.id]: [newItem, ...(prev[mod.id] || [])],
    }));
    setTitle("");
    setAmount("");
    setFormSuccess(`Created entry ${newItem.id} successfully.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{mod.name}</h2>
          <p className="text-sm text-slate-500">{mod.shortDesc}</p>
        </div>
        <button
          type="button"
          onClick={() =>
            onPrefillCopilot(`Analyze active records in ${mod.name} and flag approval or compliance risks.`)
          }
          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Analyze {mod.name} with AI
        </button>
      </div>

      <form
        onSubmit={handleCreateRecord}
        className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800">Quick Transaction Entry</h3>
          <button
            type="button"
            onClick={() => {
              setTitle(`Standard ${mod.name} Batch Entry`);
              setAmount("₹4,50,000");
              setFormError("");
            }}
            className="text-xs text-indigo-600 hover:underline"
          >
            Auto-fill sample values
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Transaction / Document Reference"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="text-sm border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <input
            type="text"
            placeholder="Value / Quantity (e.g., ₹5,20,000)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="text-sm border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg px-4 py-2 transition"
          >
            <PlusCircle className="w-4 h-4" />
            Create Record
          </button>
        </div>

        {formError && (
          <p role="alert" className="text-xs text-rose-600 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5" /> {formError}
          </p>
        )}
        {formSuccess && (
          <p className="text-xs text-emerald-600 flex items-center gap-1.5">
            <CheckCircle className="w-3.5 h-3.5" /> {formSuccess}
          </p>
        )}
      </form>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4">Reference ID</th>
              <th className="py-3 px-4">Description</th>
              <th className="py-3 px-4">Amount / Metric</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Date / Terms</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {records.map((rec) => (
              <tr key={rec.id} className="hover:bg-slate-50">
                <td className="py-3 px-4 font-mono text-xs font-semibold text-indigo-700">{rec.id}</td>
                <td className="py-3 px-4 text-slate-800">{rec.title}</td>
                <td className="py-3 px-4 font-medium text-slate-900">{rec.amount}</td>
                <td className="py-3 px-4">
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                    {rec.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-xs text-slate-500">{rec.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}