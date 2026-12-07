import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email("Please enter a valid email address.").max(254);
export const passwordSchema = z
  .string()
  .min(10, "Please use at least 10 characters.")
  .max(200, "That password is too long.");

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: z.string().trim().max(60).optional().or(z.literal("")),
  adult: z.literal("on", { message: `Please confirm you are 18 or over.` }),
  terms: z.literal("on", { message: "Please accept the terms and privacy policy to continue." }),
  productEmail: z.literal("on").optional(),
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Please enter your password.").max(200),
});

export const contactSchema = z.object({
  email: emailSchema,
  topic: z.enum(["general", "membership", "privacy", "accessibility", "professionals", "press"]),
  message: z.string().trim().min(10, "Please write at least a short message.").max(5000),
});

export const reportSchema = z.object({
  lessonId: z.string().uuid(),
  reason: z.enum(["inaccurate", "outdated", "unsafe", "accessibility", "other"]),
  details: z.string().trim().max(3000).optional().default(""),
});

const score = z.coerce.number().int().min(1).max(5).optional();
export const checkinSchema = z.object({
  wellbeing: score, comfort: score, confidence: score, stress: score, familiarity: score,
  note: z.string().trim().max(2000).optional(),
});

export const lessonEditSchema = z.object({
  title: z.string().trim().min(3).max(160),
  summary: z.string().trim().min(10).max(600),
  collectionId: z.string().max(60).optional().or(z.literal("")),
  format: z.enum(["expert_lecture", "short_video", "guided_audio", "exercise_demo", "article", "interactive_illustration", "reflection", "expert_interview", "faq", "masterclass"]),
  durationMin: z.coerce.number().int().min(1).max(240),
  difficulty: z.enum(["gentle", "foundational", "intermediate"]),
  accessTier: z.enum(["free", "premium"]),
  isGentle: z.boolean(),
  partnerVisible: z.boolean(),
  requiresClinicalReview: z.boolean(),
  riskCategories: z.array(z.enum(["diagnosis", "psychological", "internal_technique", "dilator", "rehabilitation", "symptom_management"])),
  intendedAudience: z.string().trim().min(3).max(200),
  objectives: z.array(z.string().trim().min(1).max(300)).max(12),
  precautions: z.array(z.string().trim().min(1).max(400)).max(12),
  prerequisites: z.array(z.string().trim().min(1).max(300)).max(12),
  takeaways: z.array(z.string().trim().min(1).max(300)).max(12),
  body: z.string().max(50_000),
  transcript: z.string().max(100_000),
  changeNote: z.string().trim().max(300).optional(),
});
export type LessonEditInput = z.infer<typeof lessonEditSchema>;

export function lines(v: FormDataEntryValue | null): string[] {
  return String(v ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
}

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the form and try again.";
}
