import { text, timestamp, uuid } from "drizzle-orm/pg-core";
import { classify } from "../classification.ts";
import { nullable, pkUuidV7, timestamps } from "../columns.ts";
import { defineSchemaTable } from "../define-table.ts";
import { authSchema } from "./auth.ts";
import { user } from "./auth-user.ts";

export const account = defineSchemaTable(authSchema, "account", {
  id: pkUuidV7(),
  // BA fields accountId/providerId — SQL names avoid *_id FK lint (external ids).
  accountId: classify.interne(text("account_key").notNull()),
  providerId: classify.interne(text("provider_key").notNull()),
  userId: classify.interne(
    uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  ),
  accessToken: nullable("OAuth access token")(
    classify.sensible(text("access_token")),
  ),
  refreshToken: nullable("OAuth refresh token")(
    classify.sensible(text("refresh_token")),
  ),
  idToken: nullable("OAuth id token")(classify.sensible(text("id_token"))),
  accessTokenExpiresAt: nullable("OAuth access expiry")(
    classify.interne(
      timestamp("access_token_expires_at", {
        withTimezone: true,
        mode: "date",
      }),
    ),
  ),
  refreshTokenExpiresAt: nullable("OAuth refresh expiry")(
    classify.interne(
      timestamp("refresh_token_expires_at", {
        withTimezone: true,
        mode: "date",
      }),
    ),
  ),
  scope: nullable("OAuth scope")(classify.interne(text("scope"))),
  password: nullable("credential hash only")(classify.sensible(text("password"))),
  ...timestamps(),
});
