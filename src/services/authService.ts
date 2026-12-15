import { apiClient } from "./apiClient";
import { queryClient } from "../lib/queryClient";
import { broadcastTabSyncEvent } from "../context/TabContext";
import {
  AuthLoginRequest,
  AuthRegisterRequest,
  AuthResponse,
  UserMeResponse,
} from "../models/auth.models";

const AUTH_KEYS = [
  "auth_token",
  "auth_refresh_token",
  "auth_user",
  "auth_role",
  "auth_user_id",
] as const;

const LOGIN_REDIRECT_URL = `${import.meta.env.BASE_URL}login`;

export function getAuthStorageItem(key: (typeof AUTH_KEYS)[number]): string | null {
  return localStorage.getItem(key) ?? sessionStorage.getItem(key);
}

export function clearAuthStorage(): void {
  for (const key of AUTH_KEYS) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("trident:auth-changed"));
  }
}

function writeAuthSession(data: AuthResponse, persist: boolean): void {
  for (const key of AUTH_KEYS) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
  const target = persist ? localStorage : sessionStorage;
  // Refresh token is kept exclusively in the backend-managed HttpOnly; SameSite=Strict cookie (never in Web Storage).
  target.setItem("auth_token", data.token);
  target.setItem("auth_user", data.username);
  target.setItem("auth_role", data.role);
  target.setItem("auth_user_id", data.userId);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("trident:auth-changed"));
  }
}

export const authService = {
  async login(
    request: AuthLoginRequest,
    options?: { keepSignedIn?: boolean }
  ): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>("/v1/auth/login", request, {
      withCredentials: true,
    });
    const data = response.data;
    writeAuthSession(data, options?.keepSignedIn ?? true);
    return data;
  },

  async register(request: AuthRegisterRequest): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>("/v1/auth/register", request, {
      withCredentials: true,
    });
    const data = response.data;
    writeAuthSession(data, true);
    return data;
  },

  async getMe(): Promise<UserMeResponse> {
    const response = await apiClient.get<UserMeResponse>("/v1/auth/me");
    return response.data;
  },

  logout(): void {
    const token = getAuthStorageItem("auth_token");
    const baseURL = import.meta.env.VITE_API_BASE_URL || "/api";

    // Real server-side JWT & HttpOnly refresh cookie revocation in backend blocklist (survives page redirect)
    try {
      void fetch(`${baseURL}/v1/auth/logout`, {
        method: "POST",
        keepalive: true,
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
    } catch {
      // Continue local logout even if backend is offline
    }

    broadcastTabSyncEvent("LOGOUT");
    queryClient.clear();
    clearAuthStorage();
    window.location.href = LOGIN_REDIRECT_URL;
  },

  isAuthenticated(): boolean {
    return !!getAuthStorageItem("auth_token");
  },

  getCurrentRole(): string {
    return getAuthStorageItem("auth_role") || "";
  },

  getCurrentUsername(): string {
    return getAuthStorageItem("auth_user") || "Anonymous";
  },

  getCurrentUserId(): string | null {
    return getAuthStorageItem("auth_user_id");
  },

  async impersonateRole(targetRole: string): Promise<AuthResponse> {
    const isPersistent = !!localStorage.getItem("auth_token");
    const response = await apiClient.post<AuthResponse>("/v1/auth/impersonate", { targetRole });
    const data = response.data;
    writeAuthSession(data, isPersistent);
    return data;
  },
};
