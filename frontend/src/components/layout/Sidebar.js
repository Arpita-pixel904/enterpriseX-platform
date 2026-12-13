"use client";

import React from "react";
import {
  LayoutDashboard,
  Landmark,
  ShoppingCart,
  Warehouse,
  TrendingUp,
  Building2,
  Lock,
} from "lucide-react";
import { ERP_MODULES, canAccessModule } from "../../data/erpMockData";
import { useAuthRole } from "../../context/AuthRoleContext";

const ICONS = {
  executive: LayoutDashboard,
  finance: Landmark,
  procurement: ShoppingCart,
  inventory: Warehouse,
  sales: TrendingUp,
  vendors: Building2,
};

export default function Sidebar() {
  const { currentRole, activeModule, setActiveModule } = useAuthRole();

  return (
    <aside className="w-72 bg-slate-900 text-slate-100 min-h-screen flex flex-col border-r border-slate-800">
      <div className="p-5 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-indigo-500 flex items-center justify-center font-bold text-white">
            EX
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight">EnterpriseX</h1>
            <p className="text-xs text-slate-400">Integrated ERP Suite</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1" aria-label="ERP Modules">
        {ERP_MODULES.map((mod) => {
          const Icon = ICONS[mod.id] || LayoutDashboard;
          const allowed = canAccessModule(currentRole.id, mod.id);
          const isActive = activeModule === mod.id;

          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => allowed && setActiveModule(mod.id)}
              disabled={!allowed}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left text-sm transition ${
                isActive
                  ? "bg-indigo-600 text-white font-medium"
                  : allowed
                  ? "text-slate-300 hover:bg-slate-800 hover:text-white"
                  : "text-slate-500 bg-slate-900/40 cursor-not-allowed opacity-60"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{mod.name}</span>
              </span>
              {!allowed && <Lock className="w-3.5 h-3.5 text-slate-500" title="Restricted for current role" />}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 text-xs text-slate-400">
        <p className="font-medium text-slate-300">Active Role Context</p>
        <p>{currentRole.label}</p>
        <p className="text-slate-500">{currentRole.department}</p>
      </div>
    </aside>
  );
}