import { EmailProvider } from "./email-provider.interface";
import { MockEmailProvider } from "./mock.provider";
import { ResendProvider } from "./resend.provider";
import { SmtpProvider, smtpConfigError } from "./smtp.provider";

type ProviderKey = "resend" | "smtp" | "mock";

export class EmailFactory {
  private static providers: Map<string, EmailProvider> = new Map();

  /**
   * Resolve the configured email provider.
   *
   * Accepts EMAIL_PROVIDER (documented in .env.example) and the legacy
   * DEFAULT_EMAIL_PROVIDER name. "console" is an alias for the mock provider,
   * which logs instead of sending, and is refused in production outside demo
   * mode: silently dropping order and password-reset emails is worse than an
   * error (AGENTS.md section 6).
   */
  public static getProvider(name?: string): EmailProvider {
    const requested = (
      name ||
      process.env.EMAIL_PROVIDER ||
      process.env.DEFAULT_EMAIL_PROVIDER ||
      "console"
    ).toLowerCase();

    const key: ProviderKey = requested === "resend" || requested === "smtp" ? requested : "mock";

    if (key === "resend" && (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM)) {
      throw new Error("EMAIL_PROVIDER=resend requires RESEND_API_KEY and EMAIL_FROM to be set");
    }
    if (key === "smtp") {
      const error = smtpConfigError();
      if (error) throw new Error(error);
    }
    if (key === "mock" && process.env.NODE_ENV === "production" && process.env.APP_MODE !== "demo") {
      throw new Error("No email provider is configured: set EMAIL_PROVIDER to smtp or resend");
    }

    if (!this.providers.has(key)) {
      this.providers.set(
        key,
        key === "resend" ? new ResendProvider() : key === "smtp" ? new SmtpProvider() : new MockEmailProvider()
      );
    }
    return this.providers.get(key)!;
  }

  /** Test helper: drop cached provider instances. */
  public static reset(): void {
    this.providers.clear();
  }
}
