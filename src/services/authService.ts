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

export function getAuthStorageItem(key: (typeof AUTH_KEYS)[number]): string | null {
  return localStorage.getItem(key) ?? sessionStorage.getItem(key);
}

export function clearAuthStorage(): void {
  for (const key of AUTH_KEYS) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
}

function writeAuthSession(data: AuthResponse, persist: boolean): void {
  clearAuthStorage();
  const target = persist ? localStorage : sessionStorage;
  target.setItem("auth_token", data.token);
  if (data.refreshToken) {
    target.setItem("auth_refresh_token", data.refreshToken);
  }
  target.setItem("auth_user", data.username);
  target.setItem("auth_role", data.role);
  target.setItem("auth_user_id", data.userId);
}

export const authService = {
  async login(
    request: AuthLoginRequest,
    options?: { keepSignedIn?: boolean }
  ): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>("/v1/auth/login", request);
    const data = response.data;
    writeAuthSession(data, options?.keepSignedIn ?? true);
    return data;
  },

  async register(request: AuthRegisterRequest): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>("/v1/auth/register", request);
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
    const refreshToken = getAuthStorageItem("auth_refresh_token");
    const baseURL = import.meta.env.VITE_API_BASE_URL || "/api";

    // Real server-side JWT & refresh token revocation in backend blocklist (survives page redirect)
    if (token || refreshToken) {
      try {
        void fetch(`${baseURL}/v1/auth/logout`, {
          method: "POST",
          keepalive: true,
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: refreshToken ? JSON.stringify({ refreshToken }) : undefined,
        });
      } catch {
        // Continue local logout even if backend is offline
      }
    }

    broadcastTabSyncEvent("LOGOUT");
    queryClient.clear();
    clearAuthStorage();
    window.location.href = "/login";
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
    const existingRefresh = getAuthStorageItem("auth_refresh_token");
    const response = await apiClient.post<AuthResponse>("/v1/auth/impersonate", { targetRole });
    const data = response.data;
    writeAuthSession(
      {
        ...data,
        refreshToken: data.refreshToken ?? existingRefresh ?? undefined,
      },
      isPersistent
    );
    return data;
  },
};
