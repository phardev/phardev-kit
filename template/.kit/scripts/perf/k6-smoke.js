/**
 * k6 reference smoke (KIT-0016) — load against staging before each jalon.
 * Not run in PR CI. Archive results from staging runs.
 *
 *   k6 run -e BASE_URL=https://staging.example .kit/scripts/perf/k6-smoke.js
 */
import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  vus: 5,
  duration: "30s",
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<800"],
  },
};

const BASE = __ENV.BASE_URL || "http://127.0.0.1:3000";

export default function () {
  const res = http.get(`${BASE}/api/health`);
  check(res, {
    "status is 200 or 404 (placeholder)": (r) =>
      r.status === 200 || r.status === 404,
  });
  sleep(1);
}
