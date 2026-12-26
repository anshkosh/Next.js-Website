import { isolatedE2E } from "../isolated-e2e";

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail(params: SendEmailParams): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY;
  const fromEmail = process.env.EMAIL_FROM || "noreply@anshkosh.com";
  return sendWithBrevo(params, apiKey, fromEmail);
}

export async function sendNewsletterConfirmation(params: SendEmailParams): Promise<void> {
  return sendWithBrevo(params, process.env.BREVO_MARKETING_API_KEY, "newsletter@marketing.anshkosh.com");
}

async function sendWithBrevo(params: SendEmailParams, apiKey: string | undefined, fromEmail: string): Promise<void> {

  if (!apiKey) {
    throw new Error("Brevo sending configuration unavailable.");
  }

  // Loopback-only capture after validating the disposable test environment.
  const testEndpoint = isolatedE2E()
    ? "http://127.0.0.1:3181/send" : null;
  const response = await fetch(testEndpoint || "https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      sender: { name: "Anshkosh", email: fromEmail },
      to: [{ email: params.to }],
      subject: params.subject,
      htmlContent: params.html,
      textContent: params.text,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    // Keep only the short reason code. The provider's message can contain the recipient.
    const { code } = await response.json().catch(() => ({})) as { code?: unknown };
    const reason = typeof code === "string" && /^[a-z_]{1,40}$/i.test(code) ? ` ${code}` : "";
    throw new Error(`Email provider request failed (${response.status}${reason})`);
  }

  const result = await response.json().catch(() => ({}));
  console.log("[Brevo] Email sent successfully. MessageId:", result.messageId || "ok");
}
