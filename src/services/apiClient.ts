import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { parseProblemDetail, ProblemDetail } from "../models/problem-detail.models";
import { AuthResponse } from "../models/auth.models";

const baseURL = import.meta.env.VITE_API_BASE_URL || "/api";
const loginRedirectUrl = `${import.meta.env.BASE_URL}login`;

const AUTH_STORAGE_KEYS = [
  "auth_token",
  "auth_refresh_token",
  "auth_user",
  "auth_role",
  "auth_user_id",
] as const;

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

export const apiClient: AxiosInstance = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 30000,
});

function clearAllAuthStorage(): void {
  for (const key of AUTH_STORAGE_KEYS) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
}

// Single-flight mutex to avoid parallel /v1/auth/refresh races when backend rotates refresh tokens
let activeRefreshPromise: Promise<string | null> | null = null;

async function performSilentTokenRefresh(): Promise<string | null> {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  const isPersistent = Boolean(
    localStorage.getItem("auth_token") || localStorage.getItem("auth_user")
  );
  const legacyRefreshToken =
    localStorage.getItem("auth_refresh_token") ?? sessionStorage.getItem("auth_refresh_token");

  // Prefer the backend-managed HttpOnly refresh cookie (withCredentials: true),
  // falling back to legacy body token only if an older session still holds one.
  activeRefreshPromise = axios
    .post<AuthResponse>(
      `${baseURL}/v1/auth/refresh`,
      legacyRefreshToken ? { refreshToken: legacyRefreshToken } : {},
      {
        withCredentials: true,
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        timeout: 15000,
      }
    )
    .then((res) => {
      const data = res.data;
      if (!data?.token) {
        return null;
      }
      const target = isPersistent ? localStorage : sessionStorage;
      target.setItem("auth_token", data.token);
      localStorage.removeItem("auth_refresh_token");
      sessionStorage.removeItem("auth_refresh_token");
      if (data.username) target.setItem("auth_user", data.username);
      if (data.role) target.setItem("auth_role", data.role);
      if (data.userId) target.setItem("auth_user_id", data.userId);
      return data.token;
    })
    .catch(() => null)
    .finally(() => {
      activeRefreshPromise = null;
    });

  return activeRefreshPromise;
}

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem("auth_token") ?? sessionStorage.getItem("auth_token");
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    } else if (import.meta.env.VITE_ENABLE_MOCK_HEADERS === "true" && config.headers) {
      const role = localStorage.getItem("auth_role") ?? sessionStorage.getItem("auth_role");
      const userId = localStorage.getItem("auth_user_id") ?? sessionStorage.getItem("auth_user_id");
      if (role) config.headers["X-User-Role"] = role;
      if (userId) config.headers["X-User-Id"] = userId;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const requestUrl = originalRequest?.url || "";
    const isAuthEndpoint =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/register") ||
      requestUrl.includes("/auth/refresh") ||
      requestUrl.includes("/auth/logout");

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint
    ) {
      originalRequest._retry = true;
      const newAccessToken = await performSilentTokenRefresh();
      if (newAccessToken) {
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
      }
    }

    const problem: ProblemDetail = parseProblemDetail(error);
    if (error.response?.status === 401 && !isAuthEndpoint) {
      if (!window.location.pathname.includes("/login")) {
        clearAllAuthStorage();
        window.location.href = loginRedirectUrl;
      }
    }
    return Promise.reject(problem);
  }
);
