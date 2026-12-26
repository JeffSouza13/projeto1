import { describe, expect, it } from "vitest";
import { emailSchema, loginSchema, passwordSchema, profileSchema, resetPasswordSchema, signupSchema } from "../../schemas/auth";

describe("authentication schemas", () => {
  it("rejects weak passwords and accepts the security policy", () => {
    expect(passwordSchema.safeParse("weakpass").success).toBe(false);
    expect(passwordSchema.safeParse("StrongPass9").success).toBe(true);
  });

  it("requires matching signup passwords and a valid email", () => {
    expect(signupSchema.safeParse({ fullName: "Maria Silva", email: "maria@example.com", password: "StrongPass9", confirmPassword: "Different9" }).success).toBe(false);
    expect(signupSchema.safeParse({ fullName: "Maria Silva", email: "maria@example.com", password: "StrongPass9", confirmPassword: "StrongPass9" }).success).toBe(true);
  });

  it("validates login and recovery email inputs", () => {
    expect(loginSchema.safeParse({ email: "invalid", password: "x" }).success).toBe(false);
    expect(emailSchema.safeParse({ email: "person@example.com" }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ password: "StrongPass9", confirmPassword: "StrongPass9" }).success).toBe(true);
  });

  it("requires a meaningful profile name", () => {
    expect(profileSchema.safeParse({ fullName: "  Ana  " }).success).toBe(true);
    expect(profileSchema.safeParse({ fullName: "A" }).success).toBe(false);
  });
});
