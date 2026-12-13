"use client";

import React, { createContext, useContext, useState } from "react";
import { ROLES, canAccessModule } from "../data/erpMockData";

const AuthRoleContext = createContext(null);

export function AuthRoleProvider({ children }) {
  const [currentRole, setCurrentRole] = useState(ROLES[0]);
  const [activeModule, setActiveModule] = useState("executive");

  const switchRole = (roleId) => {
    const found = ROLES.find((r) => r.id === roleId);
    if (!found) return;
    setCurrentRole(found);
    if (!canAccessModule(found.id, activeModule)) {
      setActiveModule("executive");
    }
  };

  return (
    <AuthRoleContext.Provider
      value={{
        currentRole,
        switchRole,
        activeModule,
        setActiveModule,
      }}
    >
      {children}
    </AuthRoleContext.Provider>
  );
}

export function useAuthRole() {
  const ctx = useContext(AuthRoleContext);
  if (!ctx) throw new Error("useAuthRole must be used inside AuthRoleProvider");
  return ctx;
}