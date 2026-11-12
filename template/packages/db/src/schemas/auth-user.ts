import { boolean, text } from "drizzle-orm/pg-core";
import { classify } from "../classification.ts";
import { nullable, pkUuidV7, timestamps } from "../columns.ts";
import { defineSchemaTable } from "../define-table.ts";
import { authSchema } from "./auth.ts";

export const user = defineSchemaTable(authSchema, "user", {
  id: pkUuidV7(),
  name: classify.personnel(text("name").notNull()),
  email: classify.personnel(text("email").notNull().unique()),
  emailVerified: classify.interne(
    boolean("email_verified").notNull().default(false),
  ),
  image: nullable("optional avatar URL")(classify.personnel(text("image"))),
  twoFactorEnabled: classify.interne(
    boolean("two_factor_enabled").notNull().default(false),
  ),
  ...timestamps(),
});
