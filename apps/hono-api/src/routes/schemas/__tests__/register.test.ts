import { describe, expect, it } from "vitest";
import { registerSchema } from "../register.js";

describe("registerSchema subdomain", () => {
  it("rejects slugs longer than one DNS label (63 characters)", () => {
    const shape = registerSchema.shape.subdomain;
    expect(shape.safeParse("a".repeat(63)).success).toBe(true);
    expect(shape.safeParse("a".repeat(64)).success).toBe(false);
  });
});
