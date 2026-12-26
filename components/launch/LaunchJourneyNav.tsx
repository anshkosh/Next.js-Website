"use client";

import Link from "next/link";
import { LAUNCH_STAGES, launchProgress } from "@/lib/launch-journey";
import { readChecklist } from "@/lib/launch-resources";
import { useBrowserDraft } from "./useBrowserDraft";

export default function LaunchJourneyNav() {
  const { data, ready } = useBrowserDraft("anshkosh-launch-checklist-v1", readChecklist);
  const progress = launchProgress(data);
  return <div className="mx-auto mb-8 max-w-6xl px-4 pt-6 sm:px-6">
    <nav aria-label="Launch stages" className="grid gap-3 sm:grid-cols-3">
      {LAUNCH_STAGES.map((stage, index) => <a key={stage.id} href={`#${stage.id}`} className="rounded-2xl border border-gray-200 bg-gray-50 p-4 transition-colors hover:border-coral-300 focus-visible:outline-2 focus-visible:outline-coral-600">
        <span className="text-xs font-semibold text-coral-700">Step {index + 1}</span>{" "}
        <span className="mt-1 block font-heading text-xl font-bold">{stage.title}</span>{" "}
        <span className="mt-1 block text-sm text-gray-600">{stage.description}</span>
      </a>)}
    </nav>
    <div className="mt-5 rounded-2xl border border-coral-200 bg-coral-50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-heading text-xl font-bold">Your launch checklist</h2>
          <p className="mt-1 text-sm text-gray-700">{ready ? `${progress.completed} of ${progress.total} tasks complete on this device.` : "Your progress is saved on this device."}</p></div>
        <Link href="/launch-support/checklist" className="inline-flex min-h-11 items-center rounded-xl bg-coral-600 px-4 font-semibold text-white hover:bg-coral-700">{progress.completed ? "Continue checklist" : "Open checklist"}</Link>
      </div>
      <progress aria-label="Launch checklist progress" value={progress.completed} max={progress.total} className="mt-4 h-2 w-full accent-coral-600" />
      {ready && <p className="mt-2 text-sm text-gray-700">{progress.next ? `Next task: ${progress.next.title}` : "All checklist tasks are complete."}</p>}
    </div>
  </div>;
}
