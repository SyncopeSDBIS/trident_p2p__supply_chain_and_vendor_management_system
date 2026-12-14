import { z } from "zod";
import type { CanonicalRole } from "@/lib/rbac";

export type UserRole = CanonicalRole;

export interface AuthLoginRequest {
  username: string;
  password: string;
}

export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export interface AuthRegisterRequest {
  username: string;
  password: string;
  email: string;
  fullName: string;
  role: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  expiresInSeconds: number;
  username: string;
  role: string;
  userId: string;
  email: string;
  fullName: string;
  refreshToken?: string;
}

export interface UserMeResponse {
  id: string | null;
  username: string;
  email: string | null;
  fullName: string | null;
  rol: string | null;
}
