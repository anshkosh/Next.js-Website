"use client";

import Link from "./ToolLink";
import { LAUNCH_CHECKLIST, readChecklist } from "@/lib/launch-resources";
import { checklistTool, launchProgress, taskToolHref } from "@/lib/launch-journey";
import { launchLinkStyle } from "./LaunchToolLayout";
import { DraftNotice, ClearDraft } from "./ToolFields";
import { useBrowserDraft } from "./useBrowserDraft";

export default function LaunchChecklist() {
  const { data: checked, update, clear, ready, storageError: error } = useBrowserDraft("anshkosh-launch-checklist-v1", readChecklist);
  const { next } = launchProgress(checked);
  const change = (id: string, done: boolean) => update(previous => {
    const next = previous.filter(value => value !== id);
    if (done) next.push(id);
    return next;
  });
  return (
    <>
      <div className="mb-8 rounded-xl border border-gray-200 bg-white p-5">
        <p role="status" className="font-semibold">{checked.length} of {LAUNCH_CHECKLIST.length} tasks complete</p>
        <progress aria-label="Launch preparation progress" value={checked.length} max={LAUNCH_CHECKLIST.length} className="mt-3 h-2 w-full accent-coral-600" />
        <p className="mt-3 text-sm text-gray-600">Checking a task does not submit, approve or publish anything.</p>
        {ready && (next ? <div className="mt-4 rounded-lg bg-coral-50 p-4">
          <p className="text-sm font-semibold">Next task · {next.title}</p>
          <p className="mt-1 text-sm text-gray-700">{next.detail}</p>
          {next.tool && <Link href={taskToolHref(next.tool.path)} className={`${launchLinkStyle} mt-2 inline-block`}>{next.tool.title} →</Link>}
        </div> : <p className="mt-4 text-sm font-semibold text-green-800">All checklist tasks are complete.</p>)}
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error === "Loading your account…" ? error : "Your browser cannot save progress. Your checks work for this visit but will be lost on reload."}</p>}
      </div>
      <DraftNotice /><ClearDraft onClear={clear} label="Clear checklist progress" />
      <div className="mt-5 grid gap-6 md:grid-cols-2">
        {[...new Set(LAUNCH_CHECKLIST.map(item => item.group))].map(group => (
          <section key={group} aria-labelledby={`group-${group.replaceAll(" ", "-")}`} className="rounded-2xl border border-gray-200 bg-white p-6">
            <h2 id={`group-${group.replaceAll(" ", "-")}`} className="mb-5 font-heading text-2xl font-bold">{group}</h2>
            <ul className="space-y-5">{LAUNCH_CHECKLIST.filter(item => item.group === group).map(item => (
              <li key={item.id}><label className="flex cursor-pointer items-start gap-3"><input type="checkbox" disabled={!ready} checked={checked.includes(item.id)} onChange={event => change(item.id, event.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-coral-600" /><span><span className="block text-sm font-semibold">{item.title}</span><span className="mt-1 block text-sm leading-relaxed text-gray-600">{item.detail}</span></span></label>{checklistTool(item.id) && item.id !== "privacy" && <Link href={taskToolHref(checklistTool(item.id)!.path)} className={`${launchLinkStyle} mt-2 inline-block`}>{checklistTool(item.id)!.title} →</Link>}{item.id === "privacy" && <Link href="/privacy" className={`${launchLinkStyle} mt-2 inline-block`}>Read Anshkosh privacy information →</Link>}</li>
            ))}</ul>
          </section>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap gap-6"><Link href="/launch-support/kit" className={launchLinkStyle}>Prepare your launch kit →</Link><Link href="/launch-support/directories" className={launchLinkStyle}>Find relevant directories →</Link></div>
    </>
  );
}
