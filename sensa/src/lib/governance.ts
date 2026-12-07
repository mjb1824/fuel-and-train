import type { AppRole, WorkflowStatus } from "./types";
import { can } from "./rbac";

/**
 * Editorial workflow: Draft → Expert review → Revision → Approved → Published → Periodic review.
 * This module decides which actions the UI offers. The database trigger in
 * db/migrations/0002_governance.sql is the final guard and cannot be bypassed.
 */
export type WorkflowAction =
  | "submit_for_review" | "approve_nonclinical" | "publish" | "archive" | "restore"
  | "record_review" | "edit";

export interface GovernedItem {
  status: WorkflowStatus;
  requiresClinicalReview: boolean;
  riskCategories: string[];
  publishedVersion: number | null;
  currentVersion: number;
  authorId: string | null;
}

export function requiresClinicalReview(item: Pick<GovernedItem, "requiresClinicalReview" | "riskCategories">): boolean {
  return item.requiresClinicalReview || item.riskCategories.length > 0;
}

export function allowedActions(item: GovernedItem, roles: readonly AppRole[], actorId: string): WorkflowAction[] {
  const actions: WorkflowAction[] = [];
  const clinical = requiresClinicalReview(item);
  const isOwnDraft = item.authorId === actorId;
  const canEdit = can(roles, "content.edit") && (roles.some((r) => r === "super_admin" || r === "content_editor") || isOwnDraft);

  if (item.status !== "archived" && canEdit) actions.push("edit");
  if ((item.status === "draft" || item.status === "revision") && canEdit) actions.push("submit_for_review");
  if (item.status === "in_review" && clinical && can(roles, "content.review") && !isOwnDraft) actions.push("record_review");
  if (item.status === "in_review" && !clinical && can(roles, "content.approve_nonclinical")) actions.push("approve_nonclinical");
  if (item.status === "approved" && can(roles, "content.publish")) actions.push("publish");
  if (item.status !== "archived" && can(roles, "content.archive")) actions.push("archive");
  if (item.status === "archived" && can(roles, "content.archive")) actions.push("restore");
  return actions;
}

export const STATUS_LABELS: Record<WorkflowStatus, string> = {
  draft: "Draft",
  in_review: "In expert review",
  revision: "Needs revision",
  approved: "Approved",
  published: "Published",
  archived: "Archived",
};

/** Months until a published item is due for periodic clinical review. */
export const REVIEW_INTERVAL_MONTHS = 12;
