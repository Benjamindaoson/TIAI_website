import assert from "node:assert/strict";
import { createServer } from "vite";

// Fail even if the dev runner exits early during module initialization.
process.exitCode = 1;
const server = await createServer({ logLevel: "warn", server: { host: "127.0.0.1", port: 0 } });
try {
  await server.listen();
  for (const [path, marker] of [["/en", "Educating the Next Generation"], ["/zh/blog/welcome", "我们的使命"]]) {
    const response = await fetch(new URL(path, server.resolvedUrls.local[0]));
    assert.equal(response.status, 200, path);
    assert.ok((await response.text()).includes(marker), path);
  }
} finally {
  await server.close();
}
console.log("Development Worker served the English homepage and Chinese MDX article.");
process.exitCode = 0;
