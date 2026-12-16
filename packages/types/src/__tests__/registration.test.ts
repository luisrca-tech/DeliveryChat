import { describe, expect, it } from "vitest";
import { registrationSchema } from "../schemas/registration";

const base = {
  companyName: "Acme",
  fullName: "Ada",
  email: "ada@example.com",
  password: "password1",
  confirmPassword: "password1",
};

describe("registrationSchema subdomain", () => {
  it("accepts a 63-character slug (DNS label limit)", () => {
    const result = registrationSchema.safeParse({
      ...base,
      subdomain: "a".repeat(63),
    });
    expect(result.success).toBe(true);
  });

  it("rejects slugs longer than 63 characters", () => {
    const result = registrationSchema.safeParse({
      ...base,
      subdomain: "a".repeat(64),
    });
    expect(result.success).toBe(false);
  });
});
