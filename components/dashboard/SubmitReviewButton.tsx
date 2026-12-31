"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { submitForReview } from "@/app/actions/startup.actions";

export default function SubmitReviewButton({
  startupId,
}: {
  startupId: string;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const [adultConfirmed, setAdultConfirmed] = useState(false);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const res = await submitForReview(startupId, adultConfirmed);
      if (res.error) {
        alert(res.error);
        // If incomplete, direct founder to the edit page to complete missing fields
        if (
          res.error.toLowerCase().includes("description") ||
          res.error.toLowerCase().includes("website") ||
          res.error.toLowerCase().includes("valid")
        ) {
          router.push(`/startup/${startupId}/edit`);
        }
      } else {
        if (res.notificationPending) alert("Your startup was submitted successfully. The notification is delayed and will be retried automatically.");
        router.refresh();
      }
    } catch (err) {
      console.error("Submit for review error:", err);
      alert("Failed to submit for review. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
    <label className="mb-2 flex gap-2 text-sm"><input type="checkbox" checked={adultConfirmed} onChange={e => setAdultConfirmed(e.target.checked)} /> I confirm I am 18 or older.</label>
    <button
      type="button"
      onClick={handleSubmit}
      disabled={isSubmitting || !adultConfirmed}
      className="w-full flex min-h-11 justify-center items-center gap-1 bg-coral-600 text-white rounded-xl text-sm font-semibold hover:bg-coral-700 transition-colors disabled:opacity-50"
    >
      {isSubmitting ? "Submitting..." : "Submit"}
    </button>
    </div>
  );
}
