"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest } from "@/services/api";

const AuthContext = createContext(null);

export function getDefaultRouteForRole(role) {
  if (role === "admin" || role === "super_admin") {
    return "/admin";
  }
  return "/account";
}

export function formatRoleLabel(role) {
  if (role === "super_admin") return "Super Admin";
  if (role === "admin") return "Admin";
  return "Maker";
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const hydrateUser = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest("/auth/me");
      setUser(res.data?.user || null);
    } catch (error) {
      if (error.status === 401) {
        try {
          const refreshed = await apiRequest("/auth/refresh", { method: "POST" });
          setUser(refreshed.data?.user || null);
        } catch {
          setUser(null);
        }
      } else {
        setUser(null);
      }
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

  async function verifyEmail(token) {
    const res = await apiRequest("/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ token }),
    });
    if (res.data?.user) {
      setUser(res.data.user);
    }
    return res;
  }

  async function resendVerification() {
    return apiRequest("/auth/resend-verification", { method: "POST" });
  }

  async function forgotPassword(email) {
    return apiRequest("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  }

  async function resetPassword({ token, password }) {
    const res = await apiRequest("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, password }),
    });
    setUser(null);
    return res;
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
        verifyEmail,
        resendVerification,
        forgotPassword,
        resetPassword,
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
