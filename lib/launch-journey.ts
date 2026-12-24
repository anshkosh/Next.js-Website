import { LAUNCH_CHECKLIST } from "./launch-resources";

export const LAUNCH_STAGES = [
  { group: "Think it through", id: "validate", title: "Validate your idea", description: "Test your assumptions and define your first build." },
  { group: "Make it clear", id: "prepare", title: "Prepare your launch", description: "Turn your evidence into clear launch materials." },
  { group: "Get ready to launch", id: "reach", title: "Reach your audience", description: "Choose channels, check readiness and track submissions." },
] as const;

const taskTools: Record<(typeof LAUNCH_CHECKLIST)[number]["id"], { title: string; path: string } | null> = {
  problem: { title: "Open validation planner", path: "validation" },
  evidence: { title: "Open validation planner", path: "validation" },
  profile: { title: "Open startup profile", path: "" },
  website: null,
  assets: { title: "Open launch card maker", path: "launch-card" },
  copy: { title: "Open launch kit", path: "kit" },
  privacy: { title: "Open launch kit", path: "kit" },
  fit: { title: "Open directory catalogue", path: "directories" },
  consent: { title: "Open launch kit", path: "kit" },
  measure: { title: "Open submission tracker", path: "tracker" },
  respond: { title: "Open submission tracker", path: "tracker" },
};

export function checklistTool(id: (typeof LAUNCH_CHECKLIST)[number]["id"]) { return taskTools[id]; }

export function launchProgress(checked: string[]) {
  const completed = new Set(checked);
  const next = LAUNCH_CHECKLIST.find(task => !completed.has(task.id));
  return {
    completed: LAUNCH_CHECKLIST.filter(task => completed.has(task.id)).length,
    total: LAUNCH_CHECKLIST.length,
    next: next ? { ...next, tool: taskTools[next.id] } : undefined,
  };
}

export function taskToolHref(path: string) {
  return path ? `/launch-support/${path}` : "/startup/new";
}
