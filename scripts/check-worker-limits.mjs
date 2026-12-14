import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = ".cloudflare/output/v1/workers/default/assets";
const sizes = readdirSync(root, { recursive: true })
  .map(path => statSync(join(root, path))).filter(file => file.isFile()).map(file => file.size);
const largest = Math.max(...sizes);
const profile = JSON.parse(execFileSync(process.execPath, [
  "node_modules/cf/bin/cf", "workers", "check", "--prebuilt", "--outfile", ".cloudflare/startup.cpuprofile",
], { encoding: "utf8" }));

// The asset count conservatively includes build metadata excluded by the uploader.
assert.ok(sizes.length > 0 && sizes.length <= 20_000, "Workers Free asset count");
assert.ok(largest <= 25 * 1024 ** 2, "Workers Free individual asset limit");
assert.ok(profile.bundle.sizeBytes > 0 && profile.bundle.sizeBytes <= 64 * 1024 ** 2, "Worker uncompressed size");
console.log(JSON.stringify({
  workerBytes: profile.bundle.sizeBytes, gzipBytes: profile.bundle.gzipSizeBytes,
  assetFilesUpperBound: sizes.length, largestAssetBytes: largest,
  localStartupActiveMs: profile.startup.activeTimeMs,
}, null, 2));
