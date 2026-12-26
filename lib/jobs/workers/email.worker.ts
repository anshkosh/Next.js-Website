import { Worker } from "bullmq";
import { connection } from "../connection";
import { sendEmail, sendNewsletterConfirmation } from "@/lib/email/adapter";
import { renderEmailTemplate, getSubject, TemplateName } from "@/lib/email/templates";
import { logger } from "@/lib/logger";
import { toPlainText } from "@react-email/components";
import { emailPreferenceAllows } from "@/lib/email/preferences";
import { newsletterEmailLimitKey } from "@/lib/newsletter";
import { releaseRateLimit } from "@/lib/utils/rate-limit";

export const emailWorker = new Worker(
  "email",
  async (job) => {
    try {
      const { template, to, data, subject: customSubject } = job.data as {
        template: TemplateName;
        to: string;
        data: Record<string, unknown>;
        subject?: string;
      };

      if (!await emailPreferenceAllows(template, to)) {
        logger.info("Email skipped by account preference", { jobId: job.id, template });
        return;
      }
      const html = await renderEmailTemplate(template, data);
      const subject = customSubject || getSubject(template, data);

      const send = template === "newsletter_confirmation" ? sendNewsletterConfirmation : sendEmail;
      await send({ to, subject, html, text: toPlainText(html) });
      logger.info("Email sent successfully", { jobId: job.id, template });
    } catch (error) {
      logger.error(`Failed to send email for job ${job.id}`, { error });
      // Let the address sign up again once every try has failed. After a timeout the
      // email may still have been accepted, so the daily limit stays.
      const lastTry = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);
      if (lastTry && job.data.template === "newsletter_confirmation" && (error as Error)?.name !== "TimeoutError") {
        await releaseRateLimit(newsletterEmailLimitKey(job.data.to));
      }
      throw error;
    }
  },
  {
    connection,
    concurrency: 5,
  }
);

emailWorker.on("failed", (job, err) => {
  logger.error(`Job ${job?.id} failed with error ${err.message}`);
});
