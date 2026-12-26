import { redirect } from "next/navigation";

// Kept for the links in submission emails that were already sent.
export default function ModerationPage() {
  redirect("/admin/inbox");
}
