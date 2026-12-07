import type { AppRole } from "./types";

/** Least-privilege permission map. No permission grants access to private health data. */
export const PERMISSIONS = {
  "admin.access": ["super_admin", "content_editor", "clinical_reviewer", "customer_support"],
  "content.view_drafts": ["super_admin", "content_editor", "clinical_reviewer", "expert_contributor"],
  "content.edit": ["super_admin", "content_editor", "expert_contributor"],
  "content.create": ["super_admin", "content_editor", "expert_contributor"],
  "content.assign": ["super_admin", "content_editor"],
  "content.review": ["clinical_reviewer"],
  "content.approve_nonclinical": ["super_admin", "content_editor"],
  "content.publish": ["super_admin", "content_editor"],
  "content.archive": ["super_admin", "content_editor"],
  "reports.manage": ["super_admin", "content_editor", "clinical_reviewer"],
  "experts.manage": ["super_admin", "content_editor"],
  "experts.verify": ["super_admin"],
  "users.view": ["super_admin", "customer_support"],
  "users.roles": ["super_admin"],
  "subscriptions.grant": ["super_admin"],
  "plans.manage": ["super_admin"],
  "flags.manage": ["super_admin"],
  "support.manage": ["super_admin", "customer_support"],
  "privacy.manage": ["super_admin", "customer_support"],
  "audit.view": ["super_admin"],
  "analytics.view": ["super_admin"],
  "emails.manage": ["super_admin"],
  "translations.manage": ["super_admin", "content_editor"],
  "expert.portal": ["expert_contributor", "clinical_reviewer"],
} as const satisfies Record<string, readonly AppRole[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(roles: readonly AppRole[], permission: Permission): boolean {
  const allowed = PERMISSIONS[permission] as readonly AppRole[];
  return roles.some((r) => allowed.includes(r));
}

export class ForbiddenError extends Error {
  constructor(permission: string) {
    super(`Not permitted: ${permission}`);
  }
}

export function assertCan(roles: readonly AppRole[], permission: Permission): void {
  if (!can(roles, permission)) throw new ForbiddenError(permission);
}
