// Retain stored legacy values so existing profiles remain editable.
export const STARTUP_STAGES = [
  "Concept validation",
  "Preparing a pilot",
  "Pilot running",
  "Launched and serving customers",
  "Growing or expanding",
 ] as const;

export const LEGACY_STARTUP_STAGES = [
  "Working Software Prototype (Functional Beta)",
  "Physical Prototype / Hardware Sample Built",
  "Production-Ready V1 (Preparing Pilot Run)",
  "Active Live Service (Testing New Feature/Location)",
] as const;
