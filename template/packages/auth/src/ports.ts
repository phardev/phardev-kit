/** Outbound ports — fakes in tests; real impl later (Lots 4d / 6). */

export type AuthEvent =
  | { type: "login_success"; userId: string }
  | { type: "login_failure"; email: string }
  | { type: "login_lockout"; email: string }
  | { type: "two_factor_success"; userId: string }
  | { type: "two_factor_failure"; userId: string }
  | { type: "password_reset_requested"; email: string }
  | { type: "password_reset_refused"; email: string }
  | { type: "role_changed"; userId: string; orgId: string; role: string }
  | {
      type: "session_role_unresolved";
      userId: string;
      orgId: string;
      code: "SESSION_ROLE_UNRESOLVED";
    };

export type AuthEventSink = {
  emit(event: AuthEvent): Promise<void>;
};

export type EmailSender = {
  send(input: {
    to: string;
    subject: string;
    text: string;
  }): Promise<void>;
};

export type LeakedPasswordChecker = {
  isLeaked(password: string): Promise<boolean>;
};
