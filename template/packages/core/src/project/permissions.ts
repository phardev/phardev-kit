/** Demo matrix aligned with kit.config appRoles (member / admin). */
export const PROJECT_ROLES = ["member", "admin"] as const;

export const PROJECT_PERMISSIONS = {
  member: ["project.demoPing"],
  admin: ["project.demoPing"],
} as const;

export const PROJECT_PUBLIC_ACTIONS = ["system.health"] as const;
