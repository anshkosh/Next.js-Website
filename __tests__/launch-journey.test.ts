import { describe, expect, it } from "vitest";
import { LAUNCH_STAGES, launchProgress, taskToolHref } from "@/lib/launch-journey";
import { LAUNCH_CHECKLIST } from "@/lib/launch-resources";
import { FOUNDER_TOOLS } from "@/lib/founder-toolkit";

describe("launch journey", () => {
  it("covers every tool group and has unique anchors", () => {
    expect(new Set(LAUNCH_STAGES.map(stage => stage.id)).size).toBe(3);
    expect(new Set(LAUNCH_STAGES.map(stage => stage.group))).toEqual(new Set(FOUNDER_TOOLS.map(tool => tool.group)));
  });
  it("recommends the first unfinished task and ignores unknown or duplicate IDs", () => {
    expect(launchProgress(["problem", "problem", "unknown"])).toMatchObject({ completed: 1, next: { id: "evidence" } });
    expect(launchProgress(LAUNCH_CHECKLIST.map(task => task.id)).next).toBeUndefined();
    expect(taskToolHref("validation")).toBe("/launch-support/validation");
    expect(taskToolHref("")).toBe("/startup/new");
  });
});
