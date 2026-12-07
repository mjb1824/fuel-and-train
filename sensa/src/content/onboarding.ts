/**
 * Onboarding options. Answers express interests, never diagnoses. Suggestions are
 * based only on explicit interests and never include internal techniques, dilator
 * use or exercise demonstrations.
 */
export const goalOptions = [
  { id: "understand_vulvodynia", label: "Understand vulvodynia", collections: ["understand"] },
  { id: "painful_sex", label: "Learn about painful sex", collections: ["understand", "intimacy"] },
  { id: "pelvic_floor_tension", label: "Learn about pelvic floor tension", collections: ["pelvic-floor", "breathe-relax"] },
  { id: "body_sensations", label: "Understand my body's sensations", collections: ["sensation", "mind-pain"] },
  { id: "pleasure_awareness", label: "Explore pleasure and body awareness", collections: ["pleasure", "sensation"] },
  { id: "partner_communication", label: "Improve communication with my partner", collections: ["intimacy", "partner-academy"] },
  { id: "dilator_education", label: "Learn about vaginal dilators", collections: ["dilator-education"] },
  { id: "fear_anxiety", label: "Manage fear and anxiety related to pain", collections: ["mind-pain", "breathe-relax"] },
  { id: "support_care", label: "Support my existing professional care", collections: ["understand", "pelvic-floor"] },
  { id: "explore", label: "Explore educational content without a specific goal", collections: ["understand", "breathe-relax"] },
] as const;

export const experienceOptions = [
  { id: "diagnosed", label: "I have received a professional diagnosis" },
  { id: "seeing_specialist", label: "I am currently seeing a specialist" },
  { id: "tried_physio", label: "I have previously tried pelvic physiotherapy" },
  { id: "used_dilators", label: "I have previously used dilators" },
  { id: "new_to_topic", label: "I am new to this topic" },
  { id: "prefer_not", label: "I prefer not to say" },
] as const;

export const learningPrefOptions = [
  { id: "short_daily", label: "Short daily sessions" },
  { id: "weekly_programs", label: "Structured weekly programmes" },
  { id: "independent", label: "Independent exploration" },
  { id: "expert_lectures", label: "Expert lectures" },
  { id: "audio_relaxation", label: "Audio-guided relaxation" },
  { id: "partner_resources", label: "Partner resources" },
] as const;

export const timeOptions = [
  { id: "5", label: "5 minutes a day", maxMinutes: 5 },
  { id: "10", label: "10 minutes a day", maxMinutes: 10 },
  { id: "15", label: "15 minutes a day", maxMinutes: 15 },
  { id: "20", label: "20 minutes a day", maxMinutes: 20 },
  { id: "flexible", label: "A flexible schedule", maxMinutes: 60 },
] as const;

export const SUGGESTION_EXCLUDED_RISKS = ["internal_technique", "dilator"];
export const SUGGESTION_EXCLUDED_FORMATS = ["exercise_demo"];
