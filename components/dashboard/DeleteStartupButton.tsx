"use client";
import RemovalButton from "@/components/admin/RemovalButton";
export default function DeleteStartupButton({ startupId, startupName }: { startupId: string; startupName: string }) {
  return <RemovalButton kind="STARTUP" id={startupId} name={startupName} owner label="Delete startup" />;
}
