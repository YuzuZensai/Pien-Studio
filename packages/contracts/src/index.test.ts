import { describe, expect, it } from "vitest";
import { DeviceSessionRequestSchema } from "./index";

describe("api contracts", () => {
  it("accepts valid device session payload", () => {
    const result = DeviceSessionRequestSchema.safeParse({
      deviceId: "abcd1234",
      locale: "ja",
    });
    expect(result.success).toBe(true);
  });

  it("rejects unknown locale", () => {
    const result = DeviceSessionRequestSchema.safeParse({
      deviceId: "abcd1234",
      locale: "fr",
    });
    expect(result.success).toBe(false);
  });
});
