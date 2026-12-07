export type AppRole =
  | "super_admin" | "content_editor" | "clinical_reviewer" | "expert_contributor"
  | "customer_support" | "member" | "free_user" | "partner";

export const STAFF_ROLES: AppRole[] = ["super_admin", "content_editor", "clinical_reviewer", "expert_contributor", "customer_support"];

export type WorkflowStatus = "draft" | "in_review" | "revision" | "approved" | "published" | "archived";

export type ContentFormat =
  | "expert_lecture" | "short_video" | "guided_audio" | "exercise_demo" | "article"
  | "interactive_illustration" | "reflection" | "expert_interview" | "faq" | "masterclass";

export const FORMAT_LABELS: Record<ContentFormat, string> = {
  expert_lecture: "Expert lecture",
  short_video: "Short video",
  guided_audio: "Guided audio",
  exercise_demo: "Exercise demonstration",
  article: "Article",
  interactive_illustration: "Interactive illustration",
  reflection: "Reflection",
  expert_interview: "Expert interview",
  faq: "Questions & answers",
  masterclass: "Masterclass",
};

export const RISK_LABELS: Record<string, string> = {
  diagnosis: "Diagnosis",
  psychological: "Psychological",
  internal_technique: "Internal technique",
  dilator: "Dilators",
  rehabilitation: "Physical rehabilitation",
  symptom_management: "Symptom management",
};

export interface Session {
  userId: string;
  email: string;
  displayName: string | null;
  roles: AppRole[];
  isPremium: boolean;
  /** Has an accepted partner invitation from a premium member. */
  hasPartnerAccess: boolean;
  onboardingCompleted: boolean;
  isDemoAccount: boolean;
}

export interface ExpertSummary {
  id: string;
  slug: string;
  name: string;
  title: string;
  specialty: string;
  isPlaceholder: boolean;
  theme?: string;
}

export interface LessonView {
  id: string;
  slug: string;
  channel: "library" | "journal";
  title: string;
  summary: string;
  format: ContentFormat;
  durationMin: number;
  collectionId: string | null;
  collectionTitle: string | null;
  expert: ExpertSummary | null;
  difficulty: "gentle" | "foundational" | "intermediate";
  accessTier: "free" | "premium";
  isGentle: boolean;
  partnerVisible: boolean;
  requiresClinicalReview: boolean;
  riskCategories: string[];
  topic: string | null;
  status: WorkflowStatus;
  version: number;
  isDraftPreview: boolean;
  isPlaceholder: boolean;
  lastReviewedAt: Date | null;
  nextReviewAt: Date | null;
  hasPrerequisites: boolean;
}

export interface Chapter { title: string; startSec: number }

export interface LessonDetail extends LessonView {
  objectives: string[];
  precautions: string[];
  prerequisites: string[];
  takeaways: string[];
  body: string;
  transcript: string;
  chapters: Chapter[];
  references: { citation: string; url: string | null; verified: boolean }[];
  prerequisiteLessons: { id: string; slug: string; title: string }[];
  reviewer: { name: string; credentials: string[] } | null;
  author: string | null;
  intendedAudience: string;
}
