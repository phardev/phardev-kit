import { z } from "zod";

const workerAppEnvSchema = z.object({
  WORKER_DATABASE_URL: z.string().min(1),
});

export type WorkerAppEnv = z.infer<typeof workerAppEnvSchema>;

export function loadWorkerAppEnv(
  source: NodeJS.ProcessEnv = process.env,
): WorkerAppEnv {
  const parsed = workerAppEnvSchema.safeParse(source);
  if (!parsed.success) {
    const keys = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`worker app env invalid or missing: ${keys}`);
  }
  return parsed.data;
}
