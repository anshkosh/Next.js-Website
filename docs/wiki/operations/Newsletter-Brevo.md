# Newsletter marketing integration

Newsletter confirmations use the marketing Brevo account. Other transactional email continues to use the existing transactional configuration.

## Configuration

Set `BREVO_MARKETING_API_KEY` to the marketing account key and `BREVO_NEWSLETTER_LIST_ID` to the newsletter list ID (3 for Anshkosh). Configure the sender newsletter@marketing.anshkosh.com in that account. Set `BREVO_MARKETING_WEBHOOK_TOKEN` to a random secret of at least 32 characters.

If the marketing key is restricted, it needs two permissions: sending transactional email (Brevo names it `transactional.email`), for confirmations, and contacts, for the list. A key with contacts alone stores subscribers but every confirmation fails with `Email provider request failed (403 permission_denied)` in the worker-email log.

Configure a Brevo marketing unsubscribe webhook to POST to `https://www.anshkosh.com/api/newsletter/brevo-webhook` with the Authorization header set to Bearer followed by the token. Subscribe to the unsubscribed event. Keep these values in the private runtime environment.

## Confirmation limits

An address gets at most one confirmation email a day, and a network can make three requests an hour. When every delivery try for a confirmation fails, the worker gives the address its daily limit back so the person can sign up again. It keeps the limit after a timeout, because Brevo may have accepted the email. The form shows the same message whether or not the address is already subscribed.

## Release and maintenance

Apply the additive Prisma migration before starting the new application and workers. The sync worker retries pending contact changes every minute with backoff. Confirmed new subscribers are added to the marketing list. Withdrawals are recorded locally and removed from the list. Existing subscribers are not automatically imported.

Only run the backfill after Rinu authorizes it. From the application environment, use `npx tsx scripts/backfill-newsletter-brevo.ts` to count eligible subscribers. Add `--execute` to process them after authorization. To record a manual withdrawal, use `npx tsx scripts/backfill-newsletter-brevo.ts --withdraw EMAIL --execute`. Check the sync worker for pending retries.
