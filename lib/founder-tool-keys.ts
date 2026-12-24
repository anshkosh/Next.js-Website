export const CONNECTED_TOOL_KEYS = [
 "anshkosh-founder-details-v1","anshkosh-founder-kit-v1","anshkosh-mvp-v1",
 "anshkosh-validation-v1","anshkosh-runway-v1","anshkosh-launch-card-v1",
 "anshkosh-submissions-v1","anshkosh-launch-checklist-v1"
] as const;
export function validToolKey(key: string): boolean { return (CONNECTED_TOOL_KEYS as readonly string[]).includes(key); }
