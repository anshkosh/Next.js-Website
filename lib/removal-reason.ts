export function validStaffRemovalReason(reason: unknown): reason is string {
  return typeof reason === "string" && reason.trim().length <= 500 &&
    reason.trim().split(/\s+/).length >= 3;
}
