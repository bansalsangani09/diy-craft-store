"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest } from "@/services/api";

const AuthContext = createContext(null);

export function getDefaultRouteForRole(role) {
  if (role === "admin" || role === "super_admin" || role === "content_manager") {
    return "/admin";
  }
  return "/account";
}

export function formatRoleLabel(role) {
  if (role === "super_admin") return "Admin";
  if (role === "admin") return "Admin";
  if (role === "content_manager") return "Content Manager";
  return "Customer";
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const hydrateUser = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest("/auth/session");
      setUser(res.data?.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateUser();
  }, [hydrateUser]);

  async function login({ email, password }) {
    const res = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    const nextUser = res.data?.user || null;
    setUser(nextUser);
    return nextUser;
  }

  async function register({ name, email, password }) {
    const res = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    const nextUser = res.data?.user || null;
    setUser(nextUser);
    return res.data;
  }

  async function logout() {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshSession: hydrateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
