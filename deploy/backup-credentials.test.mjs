import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { backupConnection } from "./backup-credentials.mjs";

test("backup connections require a private local credential", { skip: process.platform === "win32" }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "anshkosh-backup-test-"));
  const file = path.join(dir, "backup-db-password");
  try {
    fs.writeFileSync(file, "a".repeat(64), { mode: 0o600 });
    const result = backupConnection(new URL("postgresql://app@127.0.0.1:5432/anshkosh"), dir);
    assert.deepEqual(result.args, ["-h", "127.0.0.1", "-p", "5432", "-U", "anshkosh_backup", "-d", "anshkosh"]);
    assert.equal(result.env.PGPASSWORD.length, 64);
    assert.throws(() => backupConnection(new URL("postgresql://remote.example/anshkosh"), dir));
    fs.chmodSync(file, 0o644);
    assert.throws(() => backupConnection(new URL("postgresql://127.0.0.1/anshkosh"), dir));
    fs.unlinkSync(file);
    fs.symlinkSync("/dev/null", file);
    assert.throws(() => backupConnection(new URL("postgresql://127.0.0.1/anshkosh"), dir));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
