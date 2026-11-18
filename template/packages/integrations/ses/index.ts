export {
  createSesEmailSender,
  type SesEmailSender,
  type SesEmailSenderOptions,
  type Sesv2Like,
} from "./client.ts";
export {
  createSesEmailSenderFromEnv,
  type SesFromEnvOptions,
} from "./factory.ts";
export {
  createFakeSesEmailSender,
  type FakeSesEmailSender,
} from "./fake.ts";
export {
  sesSendInputSchema,
  sesSendResultSchema,
  type SesSendInput,
} from "./schemas.ts";
