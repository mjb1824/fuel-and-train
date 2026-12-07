/**
 * Initial library outline. Titles, summaries and learning objectives are
 * editorial outlines only. Every health-related item starts as a DRAFT that
 * requires clinical review; no protocols, repetitions, frequencies, success
 * rates or references are invented here. Reviewers add references in /admin.
 */
export type Format =
  | "expert_lecture" | "short_video" | "guided_audio" | "exercise_demo" | "article"
  | "interactive_illustration" | "reflection" | "expert_interview" | "faq" | "masterclass";

export type ExpertKey = "gyn" | "physio" | "psych" | "sex" | "pain" | "derm" | "team";

export const expertKeyToSlug: Record<ExpertKey, string | null> = {
  gyn: "placeholder-gynecologist",
  physio: "placeholder-pelvic-physiotherapist",
  psych: "placeholder-clinical-psychologist",
  sex: "placeholder-sex-therapist",
  pain: "placeholder-pain-researcher",
  derm: "placeholder-vulvar-dermatologist",
  team: null,
};

export interface LessonSeed {
  slug: string;
  collection: string | null;
  channel?: "library" | "journal";
  title: string;
  summary: string;
  format: Format;
  minutes: number;
  expert: ExpertKey;
  difficulty?: "gentle" | "foundational" | "intermediate";
  access?: "free" | "premium";
  gentle?: boolean;
  partner?: boolean;
  /** false only for non-health platform content (orientation, how-to). */
  clinical?: boolean;
  risk?: string[];
  objectives?: string[];
  precautions?: string[];
  prerequisites?: string[];
  topic?: string;
}

const safetyNote = "This is general education, not a personal assessment. Stop and seek professional advice if anything feels wrong for you.";

const L = (s: LessonSeed): LessonSeed => s;

export const lessonSeeds: LessonSeed[] = [
  // ---------------------------------------------------------------- orientation (non-clinical)
  L({ slug: "welcome-to-sensa", collection: "understand", title: "Welcome to SENSA", summary: "A short tour of the platform, how lessons are organised, and how to make SENSA work at your own pace.", format: "short_video", minutes: 4, expert: "team", difficulty: "gentle", access: "free", gentle: true, clinical: false, objectives: ["Find your way around Today, Journey, Explore and Saved", "Know that every lesson is optional and can be revisited"] }),
  L({ slug: "what-sensa-can-and-cannot-offer", collection: "understand", title: "What SENSA can and cannot offer", summary: "SENSA offers education and guided experiences. It does not diagnose, prescribe or replace your healthcare professionals.", format: "article", minutes: 4, expert: "team", difficulty: "gentle", access: "free", gentle: true, clinical: false, objectives: ["Understand the educational scope of SENSA", "Know when to seek a professional assessment"] }),
  L({ slug: "defining-your-goals", collection: "understand", title: "Defining your own goals", summary: "A reflection on what you would like to understand or explore. There is no right answer and nothing to achieve.", format: "reflection", minutes: 6, expert: "team", difficulty: "gentle", access: "free", gentle: true, clinical: false, objectives: ["Write down what matters to you, privately", "Notice that goals can change over time"] }),
  L({ slug: "building-a-routine-that-fits", collection: "understand", title: "Building a routine that fits your life", summary: "How to use the routine builder to save lessons by time, format and topic — with no streaks and no pressure.", format: "short_video", minutes: 4, expert: "team", difficulty: "gentle", access: "free", gentle: true, clinical: false }),
  L({ slug: "looking-forward", collection: "understand", title: "Looking forward: choosing what comes next", summary: "Reviewing what you have explored, which resources felt useful, and which collections you might like next.", format: "reflection", minutes: 6, expert: "team", difficulty: "gentle", access: "premium", gentle: true, clinical: false }),

  // ---------------------------------------------------------------- 1 Understand
  L({ slug: "what-is-vulvodynia", collection: "understand", title: "What is vulvodynia?", summary: "An introduction to persistent vulvar pain: how it is described, how it is classified, and why it is real pain.", format: "short_video", minutes: 8, expert: "gyn", access: "free", risk: ["diagnosis"], topic: "vulvodynia", objectives: ["Describe vulvodynia in plain language", "Recognise that persistent vulvar pain is real and deserves care"] }),
  L({ slug: "what-is-vestibulodynia", collection: "understand", title: "What is vestibulodynia?", summary: "Understanding pain localised to the vulvar vestibule and how it relates to other forms of vulvar pain.", format: "short_video", minutes: 8, expert: "gyn", risk: ["diagnosis"], topic: "vestibulodynia" }),
  L({ slug: "provoked-vs-spontaneous-pain", collection: "understand", title: "Provoked versus spontaneous pain", summary: "Why clinicians ask whether pain happens with touch or on its own, and what that distinction describes.", format: "short_video", minutes: 6, expert: "gyn", risk: ["diagnosis"] }),
  L({ slug: "vulvar-anatomy", collection: "understand", title: "Vulvar anatomy, explained", summary: "A neutral, labelled tour of external vulvar anatomy and the names of each structure.", format: "interactive_illustration", minutes: 7, expert: "gyn", access: "free", topic: "anatomy" }),
  L({ slug: "pelvic-floor-anatomy", collection: "understand", title: "Pelvic floor anatomy", summary: "Where the pelvic floor muscles sit, what surrounds them and how they connect to breathing and posture.", format: "interactive_illustration", minutes: 7, expert: "physio", topic: "pelvic-floor" }),
  L({ slug: "why-diagnosis-can-be-challenging", collection: "understand", title: "Why diagnosis can be challenging", summary: "Why vulvar and pelvic pain can take time to name, and how to keep advocating for yourself.", format: "expert_interview", minutes: 9, expert: "gyn", risk: ["diagnosis"] }),
  L({ slug: "preparing-for-a-medical-appointment", collection: "understand", title: "Preparing for a medical appointment", summary: "How to describe your experience, which notes to bring, and how to ask for what you need.", format: "short_video", minutes: 6, expert: "gyn", access: "free", gentle: true, risk: ["diagnosis"] }),
  L({ slug: "common-misconceptions", collection: "understand", title: "Common misconceptions about sexual pain", summary: "Unpicking myths — including the idea that pain is imaginary or something to push through.", format: "short_video", minutes: 7, expert: "gyn" }),
  L({ slug: "treatment-approaches-overview", collection: "understand", title: "Understanding available treatment approaches", summary: "An overview of the kinds of care professionals may discuss, so you can ask informed questions. Not a recommendation.", format: "expert_lecture", minutes: 10, expert: "gyn", risk: ["diagnosis", "symptom_management"] }),

  // ---------------------------------------------------------------- 2 Breathe & Relax
  L({ slug: "intro-diaphragmatic-breathing", collection: "breathe-relax", title: "An introduction to diaphragmatic breathing", summary: "Education about how the diaphragm and pelvic floor move together, with a short guided practice.", format: "guided_audio", minutes: 6, expert: "physio", difficulty: "gentle", access: "free", gentle: true, risk: ["rehabilitation"], precautions: [safetyNote] }),
  L({ slug: "gentle-guided-relaxation", collection: "breathe-relax", title: "Gentle guided relaxation", summary: "A calm voice-guided session to settle in, with nothing to achieve.", format: "guided_audio", minutes: 8, expert: "psych", difficulty: "gentle", gentle: true, precautions: [safetyNote] }),
  L({ slug: "body-scan", collection: "breathe-relax", title: "A gentle body scan", summary: "Moving attention slowly through the body, noticing without judging.", format: "guided_audio", minutes: 10, expert: "psych", difficulty: "gentle", gentle: true }),
  L({ slug: "progressive-muscle-relaxation", collection: "breathe-relax", title: "Progressive muscle relaxation", summary: "Education about tensing and releasing muscle groups, with a guided audio practice.", format: "guided_audio", minutes: 12, expert: "physio", difficulty: "gentle", gentle: true, risk: ["rehabilitation"] }),
  L({ slug: "noticing-abdominal-tension", collection: "breathe-relax", title: "Noticing abdominal tension", summary: "A short awareness practice for the belly and lower back.", format: "guided_audio", minutes: 5, expert: "physio", difficulty: "gentle", gentle: true }),
  L({ slug: "five-minute-grounding", collection: "breathe-relax", title: "Five-minute grounding", summary: "A brief practice using the senses to arrive in the present moment.", format: "guided_audio", minutes: 5, expert: "psych", difficulty: "gentle", access: "free", gentle: true }),
  L({ slug: "evening-wind-down", collection: "breathe-relax", title: "Evening wind-down", summary: "A slow audio session for the end of the day.", format: "guided_audio", minutes: 12, expert: "psych", difficulty: "gentle", gentle: true }),

  // ---------------------------------------------------------------- 3 Pelvic Floor
  L({ slug: "pelvic-floor-function", collection: "pelvic-floor", title: "Understanding pelvic floor function", summary: "What the pelvic floor muscles do every day: support, continence, sexual function and more.", format: "short_video", minutes: 7, expert: "physio", access: "free", topic: "pelvic-floor" }),
  L({ slug: "relaxation-vs-strengthening", collection: "pelvic-floor", title: "Relaxation versus strengthening", summary: "Why some people benefit more from learning to release than to tighten — and why that needs individual assessment.", format: "short_video", minutes: 8, expert: "physio", risk: ["rehabilitation"] }),
  L({ slug: "kegel-misconceptions", collection: "pelvic-floor", title: "Common misconceptions about Kegels", summary: "Why strengthening exercises are not right for everyone, and why to ask a professional first.", format: "short_video", minutes: 6, expert: "physio", risk: ["rehabilitation"] }),
  L({ slug: "breath-and-pelvic-floor", collection: "pelvic-floor", title: "Breathing and the pelvic floor", summary: "Education about coordination between the diaphragm and pelvic floor.", format: "exercise_demo", minutes: 7, expert: "physio", risk: ["rehabilitation"], precautions: [safetyNote, "Exercise demonstrations require individual clinical review before publication."], prerequisites: ["pelvic-floor-function"] }),
  L({ slug: "pelvic-physio-explained", collection: "pelvic-floor", title: "Pelvic physiotherapy explained", summary: "What pelvic health physiotherapy is, who provides it, and what to expect.", format: "expert_lecture", minutes: 12, expert: "physio", access: "free" }),
  L({ slug: "first-physio-appointment", collection: "pelvic-floor", title: "What happens at a physiotherapy appointment?", summary: "A walk-through of a typical first visit, including your right to decline any part of an examination.", format: "short_video", minutes: 8, expert: "physio" }),
  L({ slug: "intro-to-biofeedback", collection: "pelvic-floor", title: "An introduction to biofeedback", summary: "What biofeedback is and how some clinicians use it.", format: "short_video", minutes: 6, expert: "physio", risk: ["rehabilitation"] }),

  // ---------------------------------------------------------------- 4 Move
  L({ slug: "gentle-movement-awareness", collection: "move", title: "Gentle movement and body awareness", summary: "Education about moving with curiosity and comfort rather than effort.", format: "exercise_demo", minutes: 8, expert: "physio", difficulty: "gentle", gentle: true, risk: ["rehabilitation"], precautions: [safetyNote] }),
  L({ slug: "supported-resting-positions", collection: "move", title: "Supported resting positions", summary: "Ways to use cushions and support to rest comfortably.", format: "exercise_demo", minutes: 6, expert: "physio", difficulty: "gentle", gentle: true, risk: ["rehabilitation"], precautions: [safetyNote] }),
  L({ slug: "hip-mobility-education", collection: "move", title: "Hip mobility education", summary: "How the hips relate to pelvic comfort. Movement prescriptions are not published without expert review.", format: "exercise_demo", minutes: 9, expert: "physio", risk: ["rehabilitation"], precautions: [safetyNote], prerequisites: ["gentle-movement-awareness"] }),
  L({ slug: "sitting-and-posture", collection: "move", title: "Posture and sitting awareness", summary: "Noticing how you sit through the day, with practical comfort ideas to discuss with a professional.", format: "short_video", minutes: 6, expert: "physio", risk: ["rehabilitation"] }),

  // ---------------------------------------------------------------- 5 Massage & Release
  L({ slug: "massage-as-rehab-tool", collection: "massage-release", title: "Massage as a rehabilitation tool", summary: "Why some clinicians include massage in pelvic care, and what the evidence discussion looks like.", format: "short_video", minutes: 8, expert: "physio", risk: ["rehabilitation"] }),
  L({ slug: "when-massage-may-not-be-appropriate", collection: "massage-release", title: "When massage may not be appropriate", summary: "Situations where you should not use massage and should seek professional advice first.", format: "short_video", minutes: 6, expert: "physio", access: "free", risk: ["rehabilitation"] }),
  L({ slug: "external-massage-education", collection: "massage-release", title: "External massage education", summary: "Education about external, non-internal massage of the abdomen, thighs and glutes.", format: "exercise_demo", minutes: 10, expert: "physio", risk: ["rehabilitation"], precautions: [safetyNote, "Recognise discomfort and stop at any point."], prerequisites: ["when-massage-may-not-be-appropriate"] }),
  L({ slug: "perineal-anatomy", collection: "massage-release", title: "Perineal anatomy", summary: "A neutral explanation of the perineum and surrounding structures.", format: "interactive_illustration", minutes: 6, expert: "physio" }),
  L({ slug: "manual-therapy-explained", collection: "massage-release", title: "Understanding pelvic floor manual therapy", summary: "What manual therapy by a physiotherapist involves. Internal techniques are only taught by qualified professionals.", format: "expert_lecture", minutes: 12, expert: "physio", risk: ["internal_technique", "rehabilitation"], prerequisites: ["when-massage-may-not-be-appropriate"] }),

  // ---------------------------------------------------------------- 6 Dilator Education
  L({ slug: "what-are-vaginal-dilators", collection: "dilator-education", title: "What are vaginal dilators?", summary: "An introduction to what dilators are and why a clinician might suggest them. No progression plan is given here.", format: "short_video", minutes: 7, expert: "physio", risk: ["dilator"], topic: "dilators" }),
  L({ slug: "dilator-materials-designs", collection: "dilator-education", title: "Materials and designs", summary: "Differences between dilator materials and designs, and questions to ask before choosing.", format: "short_video", minutes: 6, expert: "physio", risk: ["dilator"], prerequisites: ["what-are-vaginal-dilators"] }),
  L({ slug: "dilator-hygiene", collection: "dilator-education", title: "Hygiene and maintenance", summary: "Education about caring for dilators, to be confirmed by the reviewing physiotherapist.", format: "article", minutes: 5, expert: "physio", risk: ["dilator"], prerequisites: ["what-are-vaginal-dilators"] }),
  L({ slug: "lubricant-education", collection: "dilator-education", title: "Lubricant education", summary: "Types of lubricant and what to discuss with a professional if you have sensitive skin.", format: "article", minutes: 5, expert: "derm", risk: ["symptom_management"] }),
  L({ slug: "dilator-emotional-preparation", collection: "dilator-education", title: "Emotional preparation", summary: "Acknowledging feelings that can come up, and the reminder that discomfort is never something you must endure.", format: "guided_audio", minutes: 8, expert: "psych", risk: ["dilator", "psychological"], prerequisites: ["what-are-vaginal-dilators"] }),
  L({ slug: "questions-for-your-physio-dilators", collection: "dilator-education", title: "Questions to ask your physiotherapist", summary: "A prompt list to take to an appointment if dilators have been suggested to you.", format: "faq", minutes: 4, expert: "physio", access: "free", risk: ["dilator"] }),
  L({ slug: "when-to-pause-and-seek-guidance", collection: "dilator-education", title: "When to pause and seek guidance", summary: "Signals that mean it is time to stop and talk to your clinician.", format: "short_video", minutes: 5, expert: "physio", risk: ["dilator", "symptom_management"] }),

  // ---------------------------------------------------------------- 7 Mind & Pain
  L({ slug: "how-the-nervous-system-processes-pain", collection: "mind-pain", title: "How the nervous system processes pain", summary: "An accessible introduction to pain science. Understanding pain processing never means pain is 'in your head'.", format: "expert_lecture", minutes: 12, expert: "pain", access: "free", topic: "pain-science" }),
  L({ slug: "pain-sensitisation", collection: "mind-pain", title: "Understanding pain sensitisation", summary: "What researchers mean by sensitisation, explained without jargon.", format: "short_video", minutes: 9, expert: "pain" }),
  L({ slug: "fear-and-anticipation", collection: "mind-pain", title: "Fear and anticipation of pain", summary: "How expecting pain can affect the body, and why that response makes sense.", format: "short_video", minutes: 8, expert: "psych", risk: ["psychological"] }),
  L({ slug: "attention-and-pain", collection: "mind-pain", title: "Attention and pain perception", summary: "What research says about attention and the experience of pain.", format: "short_video", minutes: 7, expert: "pain" }),
  L({ slug: "stress-responses", collection: "mind-pain", title: "Understanding stress responses", summary: "The body's stress systems and how they interact with tension.", format: "short_video", minutes: 7, expert: "psych", risk: ["psychological"] }),
  L({ slug: "self-compassion", collection: "mind-pain", title: "Self-compassion", summary: "Treating yourself with the kindness you would offer a friend.", format: "guided_audio", minutes: 8, expert: "psych", difficulty: "gentle", gentle: true, risk: ["psychological"] }),
  L({ slug: "coping-with-uncertainty", collection: "mind-pain", title: "Coping with uncertainty", summary: "Living with questions that do not yet have answers.", format: "short_video", minutes: 8, expert: "psych", risk: ["psychological"] }),
  L({ slug: "communicating-boundaries", collection: "mind-pain", title: "Communicating personal boundaries", summary: "Language for saying what you are and are not comfortable with.", format: "short_video", minutes: 7, expert: "sex", risk: ["psychological"] }),
  L({ slug: "body-image", collection: "mind-pain", title: "Body image", summary: "How we see our bodies, and gentle ways to relate to that view.", format: "short_video", minutes: 8, expert: "psych", risk: ["psychological"] }),

  // ---------------------------------------------------------------- 8 Sensation & Body Awareness
  L({ slug: "positive-neutral-uncomfortable", collection: "sensation", title: "Positive, neutral and uncomfortable sensations", summary: "A vocabulary for noticing sensations without needing any particular one.", format: "short_video", minutes: 7, expert: "sex", difficulty: "gentle", gentle: true }),
  L({ slug: "comfortable-nonsexual-touch", collection: "sensation", title: "Identifying comfortable non-sexual touch", summary: "An optional reflection on everyday touch that feels comfortable.", format: "reflection", minutes: 8, expert: "sex", difficulty: "gentle", gentle: true, risk: ["psychological"] }),
  L({ slug: "connecting-without-expectations", collection: "sensation", title: "Connecting with your body without expectations", summary: "Body awareness with no performance goal.", format: "guided_audio", minutes: 10, expert: "sex", difficulty: "gentle", gentle: true }),
  L({ slug: "changes-in-sensation", collection: "sensation", title: "When changes in sensation need assessment", summary: "Changes in sensation that warrant speaking with a professional.", format: "short_video", minutes: 6, expert: "gyn", access: "free", risk: ["symptom_management"] }),

  // ---------------------------------------------------------------- 9 Pleasure
  L({ slug: "female-sexual-response", collection: "pleasure", title: "Understanding female sexual response", summary: "Models of sexual response, and why there is no single 'normal'.", format: "expert_lecture", minutes: 12, expert: "sex", topic: "pleasure" }),
  L({ slug: "desire-vs-arousal", collection: "pleasure", title: "Desire versus arousal", summary: "Two different experiences that are often confused.", format: "short_video", minutes: 8, expert: "sex" }),
  L({ slug: "comfort-and-context", collection: "pleasure", title: "The role of comfort and context", summary: "How safety, setting and mood shape sexual experience.", format: "short_video", minutes: 7, expert: "sex" }),
  L({ slug: "pleasure-without-penetration", collection: "pleasure", title: "Pleasure without penetration", summary: "Pleasure has many forms; penetration and orgasm are never mandatory goals.", format: "short_video", minutes: 8, expert: "sex" }),
  L({ slug: "removing-performance-pressure", collection: "pleasure", title: "Removing performance pressure", summary: "Letting go of goals and scripts.", format: "short_video", minutes: 7, expert: "sex", risk: ["psychological"] }),
  L({ slug: "understanding-orgasm", collection: "pleasure", title: "Understanding orgasm", summary: "What orgasm is, how it varies, and why its absence is not a failure.", format: "short_video", minutes: 9, expert: "sex" }),

  // ---------------------------------------------------------------- 10 Intimacy
  L({ slug: "intimacy-beyond-penetration", collection: "intimacy", title: "Intimacy beyond penetration", summary: "Many ways to share closeness.", format: "short_video", minutes: 8, expert: "sex" }),
  L({ slug: "communicating-discomfort", collection: "intimacy", title: "Communicating discomfort", summary: "Words for telling a partner something does not feel right, in the moment or later.", format: "short_video", minutes: 7, expert: "sex" }),
  L({ slug: "consent-and-changing-your-mind", collection: "intimacy", title: "Consent and changing your mind", summary: "Consent is ongoing; you can change your mind at any time.", format: "short_video", minutes: 6, expert: "sex", access: "free" }),
  L({ slug: "fear-of-disappointing-a-partner", collection: "intimacy", title: "Fear of disappointing a partner", summary: "Understanding a common worry, and talking about it.", format: "short_video", minutes: 7, expert: "psych", risk: ["psychological"] }),
  L({ slug: "sensate-focus-education", collection: "intimacy", title: "Sensate focus: what it is", summary: "Education about sensate focus, to be developed and reviewed by a qualified sex therapist.", format: "expert_lecture", minutes: 12, expert: "sex", risk: ["psychological"] }),

  // ---------------------------------------------------------------- 11 Partner Academy
  L({ slug: "partner-understanding-pelvic-pain", collection: "partner-academy", title: "For partners: understanding vulvodynia and pelvic pain", summary: "What your partner may be experiencing, explained for you.", format: "short_video", minutes: 9, expert: "gyn", access: "free", partner: true }),
  L({ slug: "partner-how-to-listen", collection: "partner-academy", title: "How to listen and offer support", summary: "Listening without fixing, and asking what would help.", format: "short_video", minutes: 7, expert: "psych", partner: true }),
  L({ slug: "partner-respecting-boundaries", collection: "partner-academy", title: "Respecting boundaries", summary: "Why boundaries build trust, and how to respond when you hear 'no'.", format: "short_video", minutes: 6, expert: "sex", partner: true }),
  L({ slug: "partner-pain-is-not-rejection", collection: "partner-academy", title: "Pain is not a lack of attraction", summary: "Why pain during intimacy says nothing about how your partner feels about you.", format: "short_video", minutes: 6, expert: "sex", access: "free", partner: true }),
  L({ slug: "partner-communication-without-pressure", collection: "partner-academy", title: "Communication without pressure", summary: "Talking about intimacy in ways that feel safe for both of you.", format: "short_video", minutes: 8, expert: "sex", partner: true }),
  L({ slug: "partner-nonpenetrative-intimacy", collection: "partner-academy", title: "Exploring non-penetrative intimacy together", summary: "Closeness and pleasure beyond penetration, at your partner's pace.", format: "short_video", minutes: 8, expert: "sex", partner: true }),
  L({ slug: "partner-supporting-care", collection: "partner-academy", title: "Supporting professional care", summary: "How to support appointments and treatment decisions without taking them over.", format: "short_video", minutes: 6, expert: "physio", partner: true }),
  L({ slug: "partner-navigating-frustration", collection: "partner-academy", title: "Navigating frustration constructively", summary: "Acknowledging your own feelings and finding support for yourself.", format: "short_video", minutes: 7, expert: "psych", partner: true }),

  // ---------------------------------------------------------------- 12 Difficult Days
  L({ slug: "difficult-day-gentle-audio", collection: "difficult-days", title: "A gentle session for a difficult day", summary: "A quiet audio session with nothing to do but rest.", format: "guided_audio", minutes: 7, expert: "psych", difficulty: "gentle", access: "free", gentle: true }),
  L({ slug: "symptom-fluctuations", collection: "difficult-days", title: "Understanding symptom fluctuations", summary: "General education about why symptoms can vary from day to day.", format: "short_video", minutes: 6, expert: "pain", risk: ["symptom_management"] }),
  L({ slug: "when-to-seek-assessment", collection: "difficult-days", title: "When to seek professional assessment", summary: "Signs that mean you should contact a healthcare professional or urgent care.", format: "article", minutes: 5, expert: "gyn", access: "free", risk: ["symptom_management"] }),
  L({ slug: "emotional-support-resources", collection: "difficult-days", title: "Emotional support resources", summary: "Where to find support, including crisis services in your country.", format: "article", minutes: 4, expert: "psych", access: "free", gentle: true, risk: ["psychological"] }),
  L({ slug: "adjusting-your-routine", collection: "difficult-days", title: "Optional routine adjustments", summary: "It is always fine to pause, shorten or skip. Ideas for a lighter day.", format: "short_video", minutes: 5, expert: "team", difficulty: "gentle", gentle: true, clinical: false }),
];

/** 12 masterclass placeholders (20–40 minute expert presentations). */
export const masterclassSeeds: LessonSeed[] = [
  ["mc-understanding-vulvodynia", "understand", "Understanding Vulvodynia", "gyn", ["diagnosis"]],
  ["mc-why-sex-can-hurt", "understand", "Why Sex Can Hurt", "gyn", ["diagnosis"]],
  ["mc-pelvic-floor-explained", "pelvic-floor", "The Pelvic Floor Explained", "physio", ["rehabilitation"]],
  ["mc-pain-and-the-nervous-system", "mind-pain", "Pain and the Nervous System", "pain", []],
  ["mc-fear-and-anticipation", "mind-pain", "Understanding Fear and Anticipation", "psych", ["psychological"]],
  ["mc-science-of-female-pleasure", "pleasure", "The Science of Female Pleasure", "sex", []],
  ["mc-understanding-vaginal-dilators", "dilator-education", "Understanding Vaginal Dilators", "physio", ["dilator"]],
  ["mc-pelvic-physiotherapy-explained", "pelvic-floor", "Pelvic Physiotherapy Explained", "physio", []],
  ["mc-reconnecting-with-your-body", "sensation", "Reconnecting With Your Body", "sex", ["psychological"]],
  ["mc-navigating-intimacy", "intimacy", "Navigating Intimacy", "sex", []],
  ["mc-supporting-a-partner", "partner-academy", "Supporting a Partner With Pelvic Pain", "psych", []],
  ["mc-preparing-for-a-specialist", "understand", "Preparing for a Specialist Appointment", "gyn", ["diagnosis"]],
].map(([slug, collection, title, expert, risk], i) =>
  L({
    slug: slug as string,
    collection: collection as string,
    title: title as string,
    summary: `A ${25 + (i % 3) * 5}-minute expert masterclass. Outline and script to be developed with the presenting expert.`,
    format: "masterclass",
    minutes: 25 + (i % 3) * 5,
    expert: expert as ExpertKey,
    difficulty: "foundational",
    partner: collection === "partner-academy",
    risk: risk as string[],
  }),
);

/** 12 journal article drafts for the SEO topic clusters. */
export const articleSeeds: LessonSeed[] = [
  ["what-is-vulvodynia-guide", "What is vulvodynia?", "vulvodynia", "gyn"],
  ["what-is-vestibulodynia-guide", "What is vestibulodynia?", "vestibulodynia", "gyn"],
  ["why-does-sex-hurt", "Why does sex hurt?", "painful-sex", "gyn"],
  ["pain-during-penetration", "Pain during penetration: an overview", "painful-sex", "gyn"],
  ["pelvic-floor-tension-explained", "Pelvic floor tension, explained", "pelvic-floor", "physio"],
  ["understanding-vaginismus", "Understanding vaginismus", "vaginismus", "physio"],
  ["vulvar-discomfort-when-to-seek-help", "Vulvar discomfort: when to seek assessment", "vulvodynia", "derm"],
  ["reduced-sexual-pleasure", "Reduced sexual pleasure: factors to understand", "pleasure", "sex"],
  ["what-is-pelvic-physiotherapy", "What is pelvic physiotherapy?", "pelvic-floor", "physio"],
  ["vaginal-dilators-introduction", "Vaginal dilators: an introduction", "vaginismus", "physio"],
  ["sexual-pain-and-relationships", "Sexual pain and relationships", "painful-sex", "sex"],
  ["understanding-genital-sensation", "Understanding genital sensation", "pleasure", "sex"],
].map(([slug, title, topic, expert]) =>
  L({
    slug: slug as string,
    collection: null,
    channel: "journal",
    title: title as string,
    summary: "Draft article outline. To be written by a qualified author and clinically reviewed before publication.",
    format: "article",
    minutes: 6,
    expert: expert as ExpertKey,
    access: "free",
    topic: topic as string,
    risk: ["diagnosis"],
  }),
);

export const allLessonSeeds: LessonSeed[] = [...lessonSeeds, ...masterclassSeeds, ...articleSeeds];

/** Placeholder text written into every unreviewed version. */
export function placeholderBody(title: string, clinical: boolean): { body: string; transcript: string; takeaways: string[] } {
  if (!clinical) {
    return {
      body: `${title}\n\nThis orientation content describes how SENSA works. Final copy will be written by the editorial team.`,
      transcript: `[Transcript for "${title}" will be added when the recording is produced.]`,
      takeaways: ["Every lesson is optional.", "You can pause, repeat or skip anything at any time."],
    };
  }
  return {
    body: `[DEVELOPMENT PLACEHOLDER — NOT MEDICAL GUIDANCE]\n\nThe content for "${title}" has not been written or clinically reviewed. A qualified author will draft it, a clinical reviewer will check it within their scope, and only then can it be published.\n\nPlanned sections:\n• Introduction\n• Key concepts\n• What this means in everyday life\n• When to speak with a professional`,
    transcript: `[DEVELOPMENT PLACEHOLDER] Transcript for "${title}" will be added when the reviewed script is recorded.`,
    takeaways: ["[Placeholder] Key takeaways will be written with the reviewing expert."],
  };
}
