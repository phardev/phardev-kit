import { z } from "zod";

const workerEnvSchema = z.object({
  WORKER_DATABASE_URL: z.string().min(1),
});

export type WorkerEnv = z.infer<typeof workerEnvSchema>;

/** Validate worker env — no secret defaults (KIT-0012). */
export function loadWorkerEnv(
  source: NodeJS.ProcessEnv = process.env,
): WorkerEnv {
  const parsed = workerEnvSchema.safeParse(source);
  if (!parsed.success) {
    const keys = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`worker env invalid or missing: ${keys}`);
  }
  return parsed.data;
}
