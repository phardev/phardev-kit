/**
 * Fixture seed for model DB — writes a marker file when applied.
 * Invoked via dbTest.modelSeed / applyModelSeed({ seedPath }).
 */
import { writeFileSync } from "node:fs";

const marker = process.env.PHARDEV_SEED_MARKER;
if (!marker) {
  throw new Error("PHARDEV_SEED_MARKER is required for this fixture");
}
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL missing — seed must run against model DB");
}
writeFileSync(marker, `seeded:${process.env.DATABASE_URL}`, "utf8");
