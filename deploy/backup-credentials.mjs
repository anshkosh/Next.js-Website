import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

// The deploy and scheduled-backup processes run as deploy. Keep this credential
// out of the application environment and reject links or permissive files.
export function backupConnection(url, shared) {
  assert(["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) && url.pathname === "/anshkosh", "Unexpected backup database");
  const file = path.join(shared, "backup-db-password");
  const stat = fs.lstatSync(file);
  assert(stat.isFile() && (stat.mode & 0o077) === 0 && stat.uid === process.getuid(), "Private backup credential required");
  const password = fs.readFileSync(file, "utf8").trim();
  assert(/^[a-f0-9]{64}$/.test(password), "Invalid backup credential");
  return {
    args: ["-h", url.hostname, "-p", url.port || "5432", "-U", "anshkosh_backup", "-d", "anshkosh"],
    env: { ...process.env, PGPASSWORD: password },
  };
}
