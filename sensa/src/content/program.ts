/**
 * The flagship 12-week learning journey. An educational framework, not a
 * treatment protocol: every week is open from the start, can be paused,
 * repeated or skipped, and nothing unlocks because calendar time has passed.
 */
export interface WeekSeed {
  week: number;
  title: string;
  summary: string;
  reflection: string;
  lessons: { slug: string; role: "main" | "supporting" | "activity" | "audio" | "reading" }[];
}

export const flagshipProgram = {
  id: "foundations-12-week",
  title: "Foundations: a 12-week learning journey",
  description:
    "A structured, flexible journey through understanding your body, pain, relaxation, touch, pleasure and intimacy. Move at your own pace — pause, repeat or skip any week.",
};

export const weekSeeds: WeekSeed[] = [
  { week: 0, title: "Getting started", summary: "An introduction to SENSA, what it can and cannot offer, and your own goals.", reflection: "What would you like to understand better by the end of this journey?", lessons: [
    { slug: "welcome-to-sensa", role: "main" }, { slug: "what-sensa-can-and-cannot-offer", role: "supporting" }, { slug: "defining-your-goals", role: "activity" }, { slug: "preparing-for-a-medical-appointment", role: "reading" }, { slug: "five-minute-grounding", role: "audio" } ] },
  { week: 1, title: "Understanding your body", summary: "Vulvar and pelvic anatomy, different sensations, and the basics of pain education.", reflection: "Was there anything about anatomy that surprised you?", lessons: [
    { slug: "vulvar-anatomy", role: "main" }, { slug: "pelvic-floor-anatomy", role: "supporting" }, { slug: "what-is-vulvodynia", role: "supporting" }, { slug: "positive-neutral-uncomfortable", role: "activity" }, { slug: "gentle-guided-relaxation", role: "audio" }, { slug: "common-misconceptions", role: "reading" } ] },
  { week: 2, title: "Breathing and relaxation", summary: "Guided breathing, body awareness, and understanding tension and relaxation.", reflection: "When during your day do you notice tension most?", lessons: [
    { slug: "intro-diaphragmatic-breathing", role: "main" }, { slug: "noticing-abdominal-tension", role: "supporting" }, { slug: "progressive-muscle-relaxation", role: "supporting" }, { slug: "body-scan", role: "audio" } ] },
  { week: 3, title: "Meet your pelvic floor", summary: "Pelvic floor education, coordination, and what pelvic physiotherapy involves.", reflection: "What questions would you like to ask a pelvic health physiotherapist?", lessons: [
    { slug: "mc-pelvic-floor-explained", role: "main" }, { slug: "pelvic-floor-function", role: "supporting" }, { slug: "relaxation-vs-strengthening", role: "supporting" }, { slug: "pelvic-physio-explained", role: "reading" }, { slug: "breath-and-pelvic-floor", role: "activity" } ] },
  { week: 4, title: "The nervous system", summary: "How pain is processed, fear and anticipation, and stress and relaxation.", reflection: "How does it feel to learn that pain processing is real and physical?", lessons: [
    { slug: "how-the-nervous-system-processes-pain", role: "main" }, { slug: "pain-sensitisation", role: "supporting" }, { slug: "fear-and-anticipation", role: "supporting" }, { slug: "stress-responses", role: "reading" }, { slug: "self-compassion", role: "audio" } ] },
  { week: 5, title: "Movement and comfort", summary: "Gentle movement education and comfortable positions, with optional routines once clinically reviewed.", reflection: "Which positions or movements feel most comfortable for you?", lessons: [
    { slug: "gentle-movement-awareness", role: "main" }, { slug: "supported-resting-positions", role: "supporting" }, { slug: "sitting-and-posture", role: "supporting" }, { slug: "hip-mobility-education", role: "activity" }, { slug: "evening-wind-down", role: "audio" } ] },
  { week: 6, title: "Understanding touch", summary: "Sensory awareness, personal boundaries, and what desensitisation approaches are.", reflection: "What kinds of everyday touch feel comfortable to you?", lessons: [
    { slug: "mc-reconnecting-with-your-body", role: "main" }, { slug: "comfortable-nonsexual-touch", role: "activity" }, { slug: "communicating-boundaries", role: "supporting" }, { slug: "connecting-without-expectations", role: "audio" } ] },
  { week: 7, title: "Massage and rehabilitation tools", summary: "Manual therapy and external massage education, an introduction to dilators where appropriate, and safety prerequisites.", reflection: "Which of these tools would you like to discuss with a professional?", lessons: [
    { slug: "massage-as-rehab-tool", role: "main" }, { slug: "when-massage-may-not-be-appropriate", role: "supporting" }, { slug: "what-are-vaginal-dilators", role: "supporting" }, { slug: "questions-for-your-physio-dilators", role: "reading" }, { slug: "external-massage-education", role: "activity" } ] },
  { week: 8, title: "Building confidence", summary: "Body image, personal goals, fear and avoidance, and confidence without performance pressure.", reflection: "What does confidence mean to you, today?", lessons: [
    { slug: "body-image", role: "main" }, { slug: "coping-with-uncertainty", role: "supporting" }, { slug: "removing-performance-pressure", role: "supporting" }, { slug: "self-compassion", role: "audio" } ] },
  { week: 9, title: "Pleasure and sensation", summary: "Sexual response, positive, neutral and uncomfortable sensations, and pleasure without mandatory goals.", reflection: "What does pleasure without pressure look like for you?", lessons: [
    { slug: "mc-science-of-female-pleasure", role: "main" }, { slug: "female-sexual-response", role: "supporting" }, { slug: "desire-vs-arousal", role: "supporting" }, { slug: "pleasure-without-penetration", role: "reading" } ] },
  { week: 10, title: "Intimacy and communication", summary: "Consent, relationship communication, and intimacy without penetration.", reflection: "Is there something you would like to share with a partner, if you have one?", lessons: [
    { slug: "mc-navigating-intimacy", role: "main" }, { slug: "consent-and-changing-your-mind", role: "supporting" }, { slug: "communicating-discomfort", role: "supporting" }, { slug: "intimacy-beyond-penetration", role: "reading" } ] },
  { week: 11, title: "Navigating difficult days", summary: "Coping education, symptom fluctuations, reviewing preferences and support resources.", reflection: "What helps you most on a harder day?", lessons: [
    { slug: "symptom-fluctuations", role: "main" }, { slug: "adjusting-your-routine", role: "supporting" }, { slug: "when-to-seek-assessment", role: "reading" }, { slug: "difficult-day-gentle-audio", role: "audio" }, { slug: "emotional-support-resources", role: "supporting" } ] },
  { week: 12, title: "Looking forward", summary: "Review what you have explored, build a preferred routine, and prepare questions for professionals.", reflection: "Which resources would you like to keep close?", lessons: [
    { slug: "looking-forward", role: "main" }, { slug: "building-a-routine-that-fits", role: "supporting" }, { slug: "mc-preparing-for-a-specialist", role: "reading" }, { slug: "treatment-approaches-overview", role: "supporting" } ] },
];
