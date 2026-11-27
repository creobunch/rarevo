import { describe, expect, it, beforeAll } from "vitest";
import { signToken, verifyToken } from "@/lib/security/signed-token";
import { defaultHomeDesign, homeDesignSchema, resolveHomeDesign } from "@/theme/home-design";

describe("signed tokens (guest order claims, link-my-orders emails)", () => {
  beforeAll(() => {
    process.env.APP_SECRET = "test-secret";
  });

  it("round-trips a payload for the same purpose", () => {
    const token = signToken("guest-orders", { ids: ["a", "b"] }, 60);
    expect(verifyToken<{ ids: string[] }>("guest-orders", token)?.ids).toEqual(["a", "b"]);
  });

  it("rejects a token issued for another purpose", () => {
    const token = signToken("guest-orders", { ids: ["a"] }, 60);
    expect(verifyToken("link-guest-orders", token)).toBeNull();
  });

  it("rejects an edited payload", () => {
    const token = signToken("guest-orders", { ids: ["mine"] }, 60);
    const [, mac] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ids: ["someone-elses"], p: "guest-orders", exp: 9e9 })).toString("base64url");
    expect(verifyToken("guest-orders", `${forged}.${mac}`)).toBeNull();
  });

  it("rejects an expired token", () => {
    const token = signToken("guest-orders", { ids: ["a"] }, -1);
    expect(verifyToken("guest-orders", token)).toBeNull();
  });
});

describe("home design", () => {
  it("defaults are valid", () => {
    expect(homeDesignSchema.safeParse(defaultHomeDesign()).success).toBe(true);
  });

  it("refuses script links and data URLs", () => {
    const design = defaultHomeDesign();
    design.slides[0].href = "javascript:alert(1)";
    expect(homeDesignSchema.safeParse(design).success).toBe(false);
    const other = defaultHomeDesign();
    other.banner.desktop.src = "data:image/png;base64,xx";
    expect(homeDesignSchema.safeParse(other).success).toBe(false);
  });

  it("keeps valid blocks and falls back for broken ones", () => {
    const stored = { ...defaultHomeDesign(), ticker: ["Hello"], slides: "broken" };
    const resolved = resolveHomeDesign(stored);
    expect(resolved.ticker).toEqual(["Hello"]);
    expect(resolved.slides.length).toBe(defaultHomeDesign().slides.length);
  });
});
