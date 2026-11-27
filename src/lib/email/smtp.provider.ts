import nodemailer, { type Transporter } from "nodemailer";
import { EmailProvider, SendEmailOptions } from "./email-provider.interface";

/**
 * Any SMTP mailbox: the host's own mail (Hostinger: smtp.hostinger.com:465),
 * Zoho Mail, Google Workspace, and so on.
 *
 * SMTP_HOST, SMTP_USER and SMTP_PASSWORD are required; SMTP_PORT defaults to
 * 465 (implicit TLS). EMAIL_FROM defaults to the mailbox itself, which is what
 * most providers insist on anyway.
 */
export function smtpConfigError(): string | null {
  const missing = ["SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD"].filter((name) => !process.env[name]?.trim());
  return missing.length ? `EMAIL_PROVIDER=smtp requires ${missing.join(", ")} to be set` : null;
}

export class SmtpProvider implements EmailProvider {
  private transporter: Transporter;
  private from: string;

  constructor() {
    const port = Number(process.env.SMTP_PORT || 465);
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST!.trim(),
      port,
      // 465 is TLS from the first byte; 587 upgrades with STARTTLS, which
      // requireTLS makes mandatory so credentials never go out in plain text.
      secure: port === 465,
      requireTLS: port !== 465,
      auth: { user: process.env.SMTP_USER!.trim(), pass: process.env.SMTP_PASSWORD! },
    });
    this.from = process.env.EMAIL_FROM?.trim() || process.env.SMTP_USER!.trim();
  }

  async sendEmail(options: SendEmailOptions): Promise<boolean> {
    try {
      await this.transporter.sendMail({ from: this.from, ...options });
      return true;
    } catch (error) {
      console.error("[SmtpProvider] Send failed:", error instanceof Error ? error.message : error);
      return false;
    }
  }
}
