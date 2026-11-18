import { test as setup } from "@playwright/test";
import { join } from "node:path";
import { seedAndSignInRole } from "./helpers/seed-role.ts";

const outDir = join(process.cwd(), "e2e/.auth");

setup("session member via auth API @smoke", async () => {
  await seedAndSignInRole("member", join(outDir, "member.json"));
});

setup("session admin via auth API @smoke", async () => {
  await seedAndSignInRole("admin", join(outDir, "admin.json"));
});
