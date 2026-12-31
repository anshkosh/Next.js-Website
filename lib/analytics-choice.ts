export const ANALYTICS_CHOICE = "anshkosh_analytics";
export const ANALYTICS_EVENT = "anshkosh:cookie-choices";
export function analyticsAllowed(choice: string | undefined, dnt?: string | null, gpc?: boolean) {
  return choice === "on" && dnt !== "1" && !gpc;
}
