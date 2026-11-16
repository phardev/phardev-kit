/**
 * Resolve kit test file concurrency (KIT-0015).
 * PHARDEV_TEST_CONCURRENCY wins; else min(availableParallelism, 8).
 */
import { availableParallelism, cpus } from "node:os";

const raw = process.env.PHARDEV_TEST_CONCURRENCY;
if (raw !== undefined && raw !== "") {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) {
    console.error("PHARDEV_TEST_CONCURRENCY must be a positive integer");
    process.exit(1);
  }
  process.stdout.write(String(n));
} else {
  const cores = availableParallelism?.() ?? cpus().length;
  process.stdout.write(String(Math.max(1, Math.min(cores, 8))));
}
