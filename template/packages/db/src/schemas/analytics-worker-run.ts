import { text, timestamp } from "drizzle-orm/pg-core";
import { classify } from "../classification.ts";
import { pkUuidV7 } from "../columns.ts";
import { defineSchemaTable } from "../define-table.ts";
import { analyticsSchema } from "./analytics.ts";

/** Minimal analytics write target for worker privilege tests (Lot 6). */
export const analyticsWorkerRun = defineSchemaTable(
  analyticsSchema,
  "worker_run",
  {
    id: pkUuidV7(),
    ranAt: classify.interne(
      timestamp("ran_at", { withTimezone: true, mode: "date" })
        .notNull()
        .defaultNow(),
    ),
    note: classify.interne(text("note").notNull().default("")),
  },
);
