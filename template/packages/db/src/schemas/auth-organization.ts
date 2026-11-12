import { text } from "drizzle-orm/pg-core";
import { classify } from "../classification.ts";
import { nullable, pkUuidV7, timestamps } from "../columns.ts";
import { defineSchemaTable } from "../define-table.ts";
import { authSchema } from "./auth.ts";

/** Tenant root — FK target for app.org_id (Better Auth organization). */
export const organization = defineSchemaTable(authSchema, "organization", {
  id: pkUuidV7(),
  name: classify.interne(text("name").notNull()),
  slug: classify.interne(text("slug").notNull().unique()),
  logo: nullable("optional org logo URL")(classify.interne(text("logo"))),
  metadata: nullable("optional JSON metadata string")(
    classify.interne(text("metadata")),
  ),
  ...timestamps(),
});
