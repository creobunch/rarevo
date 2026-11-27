import { afterEach, describe, expect, it, vi } from "vitest";
import { EmailFactory } from "../src/lib/email/email.factory";
import { EmailService } from "../src/services/email.service";
import { RepositoryFactory } from "../src/repositories/repository.factory";
import type { Order } from "../src/types/database";

const ENV_KEYS = ["EMAIL_PROVIDER", "SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "NODE_ENV", "APP_MODE"] as const;
const saved = Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]));
const env = process.env as Record<string, string | undefined>;

afterEach(() => {
  for (const k of ENV_KEYS) env[k] = saved[k];
  EmailFactory.reset();
  RepositoryFactory.clearOverrides();
  vi.restoreAllMocks();
});

describe("EmailFactory", () => {
  it("names the missing SMTP settings", () => {
    env.EMAIL_PROVIDER = "smtp";
    env.SMTP_HOST = "smtp.example.test";
    delete env.SMTP_USER;
    delete env.SMTP_PASSWORD;
    expect(() => EmailFactory.getProvider()).toThrow("SMTP_USER, SMTP_PASSWORD");
  });

  it("refuses the console provider in production outside demo mode", () => {
    delete env.EMAIL_PROVIDER;
    env.NODE_ENV = "production";
    delete env.APP_MODE;
    expect(() => EmailFactory.getProvider()).toThrow(/No email provider/);
    env.APP_MODE = "demo";
    expect(() => EmailFactory.getProvider()).not.toThrow();
  });
});

describe("EmailService", () => {
  const order = (over: Partial<Order>) =>
    ({
      order_number: "ORD-1",
      total_amount: 150,
      currency: "AED",
      shipping_address: { first_name: "<b>Sam</b>", last_name: "Lee" },
      ...over,
    }) as Order;

  it("mails the account holder for a signed-in order, in the order's currency, escaped", async () => {
    RepositoryFactory.setOverride("UserRepository", {
      findByIdAsService: async () => ({ email: "member@example.test" }),
    });
    const send = vi.fn(async () => true);
    vi.spyOn(EmailFactory, "getProvider").mockReturnValue({ sendEmail: send });

    await EmailService.sendOrderConfirmation(order({ user_id: "u1", guest_email: null }));
    const mail = (send.mock.calls[0] as unknown as [{ to: string; html: string }])[0];
    expect(mail.to).toBe("member@example.test");
    expect(mail.html).toContain("AED");
    expect(mail.html).not.toContain("$");
    expect(mail.html).toContain("&lt;b&gt;Sam&lt;/b&gt;");
  });

  it("sends nothing when there is no address", async () => {
    const send = vi.fn(async () => true);
    vi.spyOn(EmailFactory, "getProvider").mockReturnValue({ sendEmail: send });
    expect(await EmailService.sendOrderStatusUpdate(order({ user_id: null, guest_email: null }), "shipped")).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });
});
