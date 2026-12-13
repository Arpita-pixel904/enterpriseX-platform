"use client";

import React, { useState } from "react";
import { AuthRoleProvider, useAuthRole } from "../context/AuthRoleContext";
import Sidebar from "../components/layout/Sidebar";
import Topbar from "../components/layout/Topbar";
import DashboardOverview from "../components/erp/DashboardOverview";
import ModuleWorkspace from "../components/erp/ModuleWorkspace";
import ErpCopilotDrawer from "../components/ai/ErpCopilotDrawer";

function ErpShell() {
  const { activeModule } = useAuthRole();
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [prefillPrompt, setPrefillPrompt] = useState("");
  const [aiAvailable, setAiAvailable] = useState(true);

  const handlePrefillCopilot = (prompt) => {
    setPrefillPrompt(prompt);
    setCopilotOpen(true);
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          onOpenCopilot={() => setCopilotOpen(true)}
          aiAvailable={aiAvailable}
          onToggleAiService={() => setAiAvailable((prev) => !prev)}
        />
        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
          {activeModule === "executive" ? (
            <DashboardOverview onPrefillCopilot={handlePrefillCopilot} />
          ) : (
            <ModuleWorkspace
              moduleId={activeModule}
              onPrefillCopilot={handlePrefillCopilot}
            />
          )}
        </main>
      </div>

      <ErpCopilotDrawer
        isOpen={copilotOpen}
        onClose={() => setCopilotOpen(false)}
        prefillPrompt={prefillPrompt}
        onClearPrefill={() => setPrefillPrompt("")}
        aiAvailable={aiAvailable}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <AuthRoleProvider>
      <ErpShell />
    </AuthRoleProvider>
  );
}