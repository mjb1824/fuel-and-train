"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { can, type Permission } from "@/lib/rbac";
import * as editorial from "@/lib/services/editorial";
import * as admin from "@/lib/services/admin";
import { grantManualSubscription, revokeManualSubscriptions } from "@/lib/services/billing";
import { lessonEditSchema, lines, firstError } from "@/lib/validation";
import type { AppRole } from "@/lib/types";
import type { FormState } from "./auth";

async function actor(permission?: Permission) {
  const s = await getSession();
  if (!s || (permission && !can(s.roles, permission))) throw new Error("Not permitted");
  return { userId: s.userId, roles: s.roles };
}

function parseLesson(form: FormData) {
  return lessonEditSchema.safeParse({
    title: form.get("title"), summary: form.get("summary"), collectionId: form.get("collectionId") ?? "", format: form.get("format"),
    durationMin: form.get("durationMin"), difficulty: form.get("difficulty"), accessTier: form.get("accessTier"),
    isGentle: form.get("isGentle") === "on", partnerVisible: form.get("partnerVisible") === "on",
    requiresClinicalReview: form.get("requiresClinicalReview") === "on", riskCategories: form.getAll("riskCategories").map(String),
    intendedAudience: form.get("intendedAudience"), objectives: lines(form.get("objectives")), precautions: lines(form.get("precautions")),
    prerequisites: lines(form.get("prerequisites")), takeaways: lines(form.get("takeaways")), body: String(form.get("body") ?? ""),
    transcript: String(form.get("transcript") ?? ""), changeNote: String(form.get("changeNote") ?? "") || undefined,
  });
}

const contentBase = (form: FormData) => (String(form.get("area")) === "expert" ? "/expert/content" : "/admin/content");

export async function saveLessonAction(_: FormState, form: FormData): Promise<FormState> {
  const a = await actor("content.edit");
  const parsed = parseLesson(form);
  if (!parsed.success) return { error: firstError(parsed.error) };
  const id = String(form.get("id") ?? "");
  let newId = id;
  try {
    if (id) await editorial.updateLesson(a, id, parsed.data);
    else newId = await editorial.createLesson(a, { ...parsed.data, channel: form.get("channel") === "journal" ? "journal" : "library" });
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (!id) redirect(`${contentBase(form)}/${newId}`);
  revalidatePath(`${contentBase(form)}/${id}`);
  return { success: "Saved as a new version. It needs review before it can be published." };
}

export async function workflowAction(form: FormData): Promise<void> {
  const a = await actor();
  const id = String(form.get("id"));
  const op = String(form.get("op"));
  if (op === "submit") await editorial.submitForReview(a, id);
  else if (op === "approve_nonclinical") await editorial.approveNonClinical(a, id);
  else if (op === "publish") await editorial.publish(a, id);
  else if (op === "archive") await editorial.archive(a, id);
  else if (op === "restore") await editorial.archive(a, id, true);
  else if (op === "assign") await editorial.assignReviewer(a, id, String(form.get("reviewerId")));
  revalidatePath(`${contentBase(form)}/${id}`);
}

export async function reviewAction(_: FormState, form: FormData): Promise<FormState> {
  const a = await actor("content.review");
  const decision = String(form.get("decision")) as "approved" | "changes_requested" | "rejected";
  if (!["approved", "changes_requested", "rejected"].includes(decision)) return { error: "Choose a decision." };
  try {
    await editorial.recordReview(a, String(form.get("id")), decision, String(form.get("notes") ?? "").slice(0, 5000), form.get("scope") === "on");
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath(`${contentBase(form)}/${form.get("id")}`);
  return { success: "Review recorded." };
}

export async function addReferenceAction(form: FormData): Promise<void> {
  const a = await actor();
  const citation = String(form.get("citation") ?? "").trim();
  const url = String(form.get("url") ?? "").trim();
  if (!citation) return;
  await editorial.addReference(a, String(form.get("id")), citation.slice(0, 1000), /^https?:\/\//.test(url) ? url : null);
  revalidatePath(`${contentBase(form)}/${form.get("id")}`);
}

export async function setRolesAction(form: FormData): Promise<void> {
  const a = await actor("users.roles");
  await admin.setStaffRoles(a, String(form.get("userId")), form.getAll("roles").map(String) as AppRole[]);
  revalidatePath("/admin/users");
}

export async function grantAction(form: FormData): Promise<void> {
  const a = await actor("subscriptions.grant");
  const userId = String(form.get("userId"));
  if (form.get("revoke") === "1") await revokeManualSubscriptions(a.userId, userId);
  else await grantManualSubscription(a.userId, userId, Math.min(Math.max(Number(form.get("months")) || 12, 1), 24));
  revalidatePath("/admin/users");
}

export async function setFlagAction(form: FormData): Promise<void> {
  const a = await actor("flags.manage");
  await admin.setFlag(a, String(form.get("key")), form.get("enabled") === "1");
  revalidatePath("/admin/flags");
}

export async function updatePlanAction(form: FormData): Promise<void> {
  const a = await actor("plans.manage");
  const toMinor = (v: FormDataEntryValue | null) => Math.round(Number(String(v ?? "").replace(",", ".")) * 100);
  const renew = String(form.get("renewsAt") ?? "").trim();
  await admin.updatePlan(a, String(form.get("id")), {
    name: String(form.get("name")), amountMinor: toMinor(form.get("amount")), currency: String(form.get("currency") ?? "eur").slice(0, 3),
    active: form.get("active") === "on", description: String(form.get("description")), stripePriceId: String(form.get("stripePriceId") ?? "").trim() || null,
    renewsAtMinor: renew ? toMinor(renew) : null,
  });
  revalidatePath("/admin/plans");
}

export async function updateReportAction(form: FormData): Promise<void> {
  const a = await actor("reports.manage");
  await admin.updateReport(a, String(form.get("id")), String(form.get("status")), String(form.get("resolution") ?? ""));
  revalidatePath("/admin/reports");
}

export async function updateSupportAction(form: FormData): Promise<void> {
  const a = await actor("support.manage");
  await admin.updateSupport(a, String(form.get("id")), String(form.get("status")));
  revalidatePath("/admin/support");
}

export async function updateExpertAction(form: FormData): Promise<void> {
  const a = await actor("experts.manage");
  await admin.updateExpert(a, String(form.get("id")), {
    name: String(form.get("name")), title: String(form.get("title")), specialty: String(form.get("specialty")), country: String(form.get("country") ?? ""),
    bio: String(form.get("bio") ?? ""), website: String(form.get("website") ?? ""), disclosures: String(form.get("disclosures") ?? ""),
    isPlaceholder: form.get("isPlaceholder") === "on", published: form.get("published") === "on",
  });
  revalidatePath("/admin/experts");
}

export async function addCredentialAction(form: FormData): Promise<void> {
  const a = await actor("experts.manage");
  const label = String(form.get("label") ?? "").trim();
  if (label) await admin.addCredential(a, String(form.get("expertId")), label.slice(0, 200));
  revalidatePath("/admin/experts");
}

export async function verifyCredentialAction(form: FormData): Promise<void> {
  const a = await actor("experts.verify");
  await admin.setCredentialVerified(a, String(form.get("id")), form.get("verified") === "1");
  revalidatePath("/admin/experts");
}

export async function updateEmailTemplateAction(form: FormData): Promise<void> {
  const a = await actor("emails.manage");
  await admin.updateEmailTemplate(a, String(form.get("key")), String(form.get("subject")), String(form.get("body")));
  revalidatePath("/admin/emails");
}
