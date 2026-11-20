import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  loginSchema,
  registerSchema,
  updatePasswordSchema,
} from "../lib/api/schemas.js";

describe("Validation Schemas - Login", () => {
  it("should validate correct email and password", () => {
    const parsed = loginSchema.safeParse({
      email: "USER@EXAMPLE.COM",
      password: "SecretPassword1",
    });

    assert.equal(parsed.success, true);
    assert.equal(parsed.data.email, "user@example.com"); // Should auto-lowercase
  });

  it("should fail on invalid email", () => {
    const parsed = loginSchema.safeParse({
      email: "not-an-email",
      password: "password123",
    });

    assert.equal(parsed.success, false);
  });

  it("should fail on empty password", () => {
    const parsed = loginSchema.safeParse({
      email: "user@example.com",
      password: "",
    });

    assert.equal(parsed.success, false);
  });
});

describe("Validation Schemas - Registration", () => {
  it("should accept valid registration details", () => {
    const parsed = registerSchema.safeParse({
      fullName: "Jane Doe",
      email: "jane@domain.com",
      password: "ValidPassword123",
      confirmPassword: "ValidPassword123",
    });

    assert.equal(parsed.success, true);
  });

  it("should reject mismatched passwords", () => {
    const parsed = registerSchema.safeParse({
      fullName: "Jane Doe",
      email: "jane@domain.com",
      password: "ValidPassword123",
      confirmPassword: "DifferentPassword456",
    });

    assert.equal(parsed.success, false);
    const hasMismatchIssue = parsed.error.issues.some((i) =>
      i.message.toLowerCase().includes("not match")
    );
    assert.ok(hasMismatchIssue, "Error should mention passwords do not match");
  });

  it("should reject short passwords under 8 characters", () => {
    const parsed = registerSchema.safeParse({
      fullName: "Jane Doe",
      email: "jane@domain.com",
      password: "short",
      confirmPassword: "short",
    });

    assert.equal(parsed.success, false);
  });
});

describe("Validation Schemas - Password Update", () => {
  it("should accept valid password change", () => {
    const parsed = updatePasswordSchema.safeParse({
      currentPassword: "OldPassword123",
      newPassword: "BrandNewPassword123",
      confirmPassword: "BrandNewPassword123",
    });

    assert.equal(parsed.success, true);
  });

  it("should reject when new password doesn't match confirmation", () => {
    const parsed = updatePasswordSchema.safeParse({
      currentPassword: "OldPassword123",
      newPassword: "BrandNewPassword123",
      confirmPassword: "TypoInPassword",
    });

    assert.equal(parsed.success, false);
  });
});

