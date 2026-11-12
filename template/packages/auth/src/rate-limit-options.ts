/** Force DB-backed rate limits even outside NODE_ENV=production. */
export function authRateLimitOptions() {
  return {
    enabled: true as const,
    storage: "database" as const,
    modelName: "rateLimit",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 10, max: 3 },
      "/request-password-reset": { window: 60, max: 3 },
      "/two-factor/*": { window: 10, max: 3 },
    },
  };
}
