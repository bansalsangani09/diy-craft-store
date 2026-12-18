const API = "/api";

let refreshPending;
export async function apiRequest(path, options = {}, retry = true) {
  if (typeof window !== "undefined" && !navigator.onLine && options.method && options.method !== "GET") {
    throw new Error("You're offline. Reconnect before continuing.");
  }
  const response = await fetch(`${API}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    cache: "no-store",
  });

  if (response.status===401 && retry && (!path.startsWith("/auth/") || path==="/auth/session" || path.startsWith("/auth/me"))) {
    refreshPending ??= apiRequest("/auth/refresh",{method:"POST"},false).finally(()=>{refreshPending=null});
    await refreshPending;
    return apiRequest(path,options,false);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    const error = new Error(data.message || "API request failed");
    error.status = response.status;
    error.code = data.error?.code;
    error.errors = data.errors;
    throw error;
  }
  return data;
}
