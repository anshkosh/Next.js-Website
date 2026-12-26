"use client";

import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { publishJournalPost, unpublishJournalPost, deleteJournalPost } from "@/app/actions/journal.actions";

interface JournalAdminActionsProps {
  postId: string;
  status: "DRAFT" | "PUBLISHED" | "SCHEDULED";
}

export default function JournalAdminActions({ postId, status }: JournalAdminActionsProps) {
  const [isPending, startTransition] = useTransition();

  const handlePublish = () => {
    startTransition(async () => {
      await publishJournalPost(postId);
    });
  };

  const handleUnpublish = () => {
    startTransition(async () => {
      await unpublishJournalPost(postId);
    });
  };

  const handleDelete = () => {
    if (!confirm("Permanently delete this post?")) return;
    startTransition(async () => {
      await deleteJournalPost(postId);
    });
  };

  if (isPending) {
    return <Loader2 size={16} className="animate-spin text-gray-500" />;
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {status === "DRAFT" ? (
        <button
          onClick={handlePublish}
          className="min-h-10 rounded-lg bg-green-700 px-4 text-sm font-semibold text-white hover:bg-green-800"
        >
          Publish
        </button>
      ) : (
        <button
          onClick={handleUnpublish}
          className="min-h-10 rounded-lg border border-gray-300 px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50"
        >
          {status === "SCHEDULED" ? "Cancel schedule" : "Unpublish"}
        </button>
      )}
      <button
        onClick={handleDelete}
        className="min-h-10 rounded-lg border border-red-300 px-4 text-sm font-semibold text-red-800 hover:bg-red-50"
      >
        Delete
      </button>
    </div>
  );
}
