import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const __dirname = dirname(fileURLToPath(import.meta.url));
const pagePath = join(
  __dirname,
  "../../template/apps/web/src/app/ui-lab/page.tsx",
);

test("ui-lab page is gated to NODE_ENV=development", () => {
  const source = readFileSync(pagePath, "utf8");
  assert.match(source, /notFound/);
  assert.match(source, /NODE_ENV\s*!==\s*["']development["']/);
});
