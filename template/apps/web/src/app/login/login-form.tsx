"use client";

import { useState, type FormEvent } from "react";
import {
  DEFAULT_LOGIN_FETCH_TIMEOUT_MS,
  runLoginSubmit,
} from "./login-form-submit.ts";

type LoginFormProps = {
  timeoutMs?: number;
};

/**
 * Browser login form — AbortSignal.timeout + catch/finally (spinner never stuck).
 */
export function LoginForm({
  timeoutMs = DEFAULT_LOGIN_FETCH_TIMEOUT_MS,
}: LoginFormProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "");
    const password = String(data.get("password") ?? "");

    setPending(true);
    setError(null);
    try {
      const result = await runLoginSubmit({
        email,
        password,
        timeoutMs,
        fetch: globalThis.fetch.bind(globalThis),
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      window.location.assign("/demo");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <label>
        E-mail
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          disabled={pending}
        />
      </label>
      <label>
        Mot de passe
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          disabled={pending}
        />
      </label>
      {error ? <p role="alert">{error}</p> : null}
      <button type="submit" disabled={pending}>
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
