import { z } from "zod";
import { validMarketingWebhook, withdrawNewsletter } from "@/lib/brevo-marketing";

const eventSchema = z.object({
  event: z.enum(["unsubscribe", "unsubscribed"]),
  email: z.string().trim().email().max(254),
  ts_event: z.number().int().positive().optional(),
});

export async function POST(request: Request) {
  if (!validMarketingWebhook(request.headers.get("authorization"))) return new Response(null, { status: 401 });
  if (Number(request.headers.get("content-length") || 0) > 8192) return new Response(null, { status: 413 });
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 8192) return new Response(null, { status: 413 });
    body = JSON.parse(raw);
  } catch { return new Response(null, { status: 400 }); }
  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) return new Response(null, { status: 400 });
  const now = Date.now();
  const time = parsed.data.ts_event ? parsed.data.ts_event * 1000 : now;
  if (time > now + 60000) return new Response(null, { status: 400 });
  try {
    await withdrawNewsletter(parsed.data.email, new Date(Math.min(time, now)));
    return new Response(null, { status: 204 });
  } catch { return new Response(null, { status: 503 }); }
}
