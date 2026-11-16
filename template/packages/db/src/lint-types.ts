export type LintIssue = {
  rule: string;
  table?: string;
  column?: string;
  message: string;
};

export type LintResult = {
  ok: boolean;
  issues: LintIssue[];
};
