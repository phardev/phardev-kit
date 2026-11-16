import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { hashPassword } from "better-auth/crypto";
import postgres from "postgres";
import {
  connectionUrl,
  E2E_ORIGIN,
  ensureE2eSecrets,
  LOGIN,
  resolveE2eUserPassword,
} from "./env.ts";
import { parseSetCookie } from "./parse-set-cookie.ts";

export async function seedAndSignInRole(
  role: "member" | "admin",
  storagePath: string,
) {
  ensureE2eSecrets();
  const email = `e2e-${role}@test.local`;
  const password = resolveE2eUserPassword();
  const { userId, orgId } = await upsertE2eUser(role, email, password);
  const cookies = await signInViaAuthApi(email, password);
  await stampActiveOrg(userId, orgId);
  mkdirSync(dirname(storagePath), { recursive: true });
  writeFileSync(
    storagePath,
    JSON.stringify({
      cookies,
      origins: [{ origin: E2E_ORIGIN, localStorage: [] }],
    }),
  );
  return { email, role, userId, storagePath };
}

async function upsertE2eUser(role: string, email: string, password: string) {
  const pwdHash = await hashPassword(password);
  const slug = `e2e-${role}-${createHash("sha256").update(role).digest("hex").slice(0, 8)}`;
  const sql = postgres(connectionUrl(LOGIN.auth), { max: 1 });
  try {
    await sql`
      INSERT INTO auth."user" (id, name, email, email_verified)
      VALUES (${randomUUID()}::uuid, ${"E2E " + role}, ${email}, true)
      ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name`;
    await sql`
      INSERT INTO auth.organization (id, name, slug)
      VALUES (${randomUUID()}::uuid, ${"E2E Org " + role}, ${slug})
      ON CONFLICT (slug) DO NOTHING`;
    const u = await sql`SELECT id FROM auth."user" WHERE email = ${email}`;
    const o = await sql`SELECT id FROM auth.organization WHERE slug = ${slug}`;
    const userId = String(u[0]!.id);
    const orgId = String(o[0]!.id);
    await sql`
      INSERT INTO auth.member (id, organization_id, user_id, role)
      VALUES (${randomUUID()}::uuid, ${orgId}::uuid, ${userId}::uuid, ${role})
      ON CONFLICT (organization_id, user_id) DO UPDATE SET role = EXCLUDED.role`;
    await sql`DELETE FROM auth.account WHERE user_id = ${userId}::uuid AND provider_key = 'credential'`;
    await sql`
      INSERT INTO auth.account (id, account_key, provider_key, user_id, password)
      VALUES (${randomUUID()}::uuid, ${userId}, 'credential', ${userId}::uuid, ${pwdHash})`;
    return { userId, orgId };
  } finally {
    await sql.end({ timeout: 5 });
  }
}

async function stampActiveOrg(userId: string, orgId: string) {
  const sql = postgres(connectionUrl(LOGIN.auth), { max: 1 });
  try {
    await sql`
      UPDATE auth.session SET active_organization_id = ${orgId}::uuid
      WHERE user_id = ${userId}::uuid`;
  } finally {
    await sql.end({ timeout: 5 });
  }
}

async function signInViaAuthApi(email: string, password: string) {
  const res = await fetch(`${E2E_ORIGIN}/api/auth/sign-in/email`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: E2E_ORIGIN,
      referer: `${E2E_ORIGIN}/login`,
    },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    throw new Error(`sign-in failed: ${res.status} ${await res.text()}`);
  }
  const cookies = (res.headers.getSetCookie?.() ?? [])
    .map(parseSetCookie)
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  if (cookies.length === 0) {
    throw new Error("sign-in: no Set-Cookie (need AUTH_COOKIE_SECURE=0)");
  }
  return cookies;
}
