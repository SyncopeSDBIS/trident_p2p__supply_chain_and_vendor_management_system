import { describe, expect, it } from "vitest";
import { loginSchema } from "../models/auth.models";

describe("loginSchema", () => {
  it("accepts valid non-empty username and password", () => {
    const result = loginSchema.safeParse({
      username: "admin",
      password: "secret",
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty username or password", () => {
    const emptyUsername = loginSchema.safeParse({
      username: "",
      password: "secret",
    });
    const emptyPassword = loginSchema.safeParse({
      username: "admin",
      password: "",
    });
    expect(emptyUsername.success).toBe(false);
    expect(emptyPassword.success).toBe(false);
  });
});
