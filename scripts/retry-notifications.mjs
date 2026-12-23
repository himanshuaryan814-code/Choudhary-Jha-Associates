// Run only on an approved live installation. A receiver must deduplicate by enquiry ID.
import { createClient } from "@supabase/supabase-js";
const {
  CONTENT_MODE,
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  LEAD_INTAKE_APPROVED,
  NOTIFICATION_WEBHOOK_URL,
  NOTIFICATION_TOKEN,
} = process.env;
if (
  CONTENT_MODE !== "live" ||
  LEAD_INTAKE_APPROVED !== "true" ||
  !SUPABASE_URL ||
  !SUPABASE_SERVICE_ROLE_KEY ||
  !NOTIFICATION_WEBHOOK_URL ||
  !NOTIFICATION_TOKEN
)
  throw Error(
    "Configure approved live intake and its notification receiver first.",
  );
const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
const { data, error } = await db
  .from("cja_enquiries")
  .select("id")
  .eq("notification", "pending")
  .order("created_at")
  .limit(50);
if (error) throw Error("Could not read the notification queue.");
let count = 0;
for (const { id } of data) {
  try {
    const response = await fetch(NOTIFICATION_WEBHOOK_URL, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + NOTIFICATION_TOKEN,
        "Content-Type": "application/json",
        "Idempotency-Key": id,
      },
      body: JSON.stringify({ id, event: "enquiry.saved" }),
      signal: AbortSignal.timeout(5000),
    });
    if (response.ok) {
      const r = await db
        .from("cja_enquiries")
        .update({ notification: "delivered" })
        .eq("id", id);
      if (!r.error) count++;
    }
  } catch {
    /* The durable queue retains this item. */
  }
}
console.log(
  "Delivered " + count + " of " + data.length + " queued notifications.",
);
