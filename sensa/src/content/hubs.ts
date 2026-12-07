/**
 * Public education hubs (/learn/[topic]). The framing copy here is general and
 * non-clinical; each hub's medical sections are DRAFT OUTLINES that must be
 * written and reviewed by qualified professionals before launch.
 */
export interface Hub {
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  intro: string;
  outline: string[];
  relatedLessons: string[];
  relatedArticles: string[];
  theme: "lavender" | "sage" | "terracotta" | "plum" | "cream";
}

export const hubs: Hub[] = [
  {
    slug: "vulvodynia",
    title: "Vulvodynia",
    metaTitle: "Vulvodynia: understanding persistent vulvar pain",
    metaDescription: "Expert-led education about vulvodynia: what it is, how it is described, and how to prepare for professional care.",
    eyebrow: "Education hub",
    intro: "Persistent vulvar pain is real, it is more common than many people realise, and you deserve to be taken seriously. This hub brings together education about vulvodynia so you can understand the language professionals use and feel more prepared for appointments.",
    outline: ["What vulvodynia means", "Provoked and spontaneous pain", "How assessment usually works", "Approaches professionals may discuss", "Living well alongside uncertainty"],
    relatedLessons: ["what-is-vulvodynia", "provoked-vs-spontaneous-pain", "why-diagnosis-can-be-challenging", "preparing-for-a-medical-appointment"],
    relatedArticles: ["what-is-vulvodynia-guide", "vulvar-discomfort-when-to-seek-help"],
    theme: "lavender",
  },
  {
    slug: "vestibulodynia",
    title: "Vestibulodynia",
    metaTitle: "Vestibulodynia: understanding pain at the vulvar vestibule",
    metaDescription: "Clear, shame-free education about vestibulodynia and how it relates to other forms of vulvar pain.",
    eyebrow: "Education hub",
    intro: "Vestibulodynia describes pain at the vestibule, the area around the vaginal opening. Here you will find education about what the term means, how it fits within vulvar pain more broadly, and questions you may want to ask.",
    outline: ["The vulvar vestibule, explained", "Vestibulodynia and vulvodynia", "What assessment may involve", "Approaches professionals may discuss"],
    relatedLessons: ["what-is-vestibulodynia", "vulvar-anatomy", "provoked-vs-spontaneous-pain"],
    relatedArticles: ["what-is-vestibulodynia-guide"],
    theme: "terracotta",
  },
  {
    slug: "painful-sex",
    title: "Painful sex",
    metaTitle: "Why does sex hurt? Education about painful sex",
    metaDescription: "Pain during sex is common and deserves care. Learn about possible contributing factors and how to talk to a professional.",
    eyebrow: "Education hub",
    intro: "Pain during sex is common, and it is never something you simply have to push through. There can be many contributing factors, and a professional assessment is the way to understand yours. This hub explains the landscape so you can ask informed questions.",
    outline: ["Why sex can hurt", "Pain during penetration", "When to seek assessment", "Talking with a partner", "Intimacy beyond penetration"],
    relatedLessons: ["common-misconceptions", "communicating-discomfort", "intimacy-beyond-penetration", "mc-why-sex-can-hurt"],
    relatedArticles: ["why-does-sex-hurt", "pain-during-penetration", "sexual-pain-and-relationships"],
    theme: "plum",
  },
  {
    slug: "pelvic-floor",
    title: "Pelvic floor",
    metaTitle: "Pelvic floor tension and pelvic physiotherapy, explained",
    metaDescription: "Understand how the pelvic floor works, why relaxation can matter as much as strength, and what pelvic physiotherapy involves.",
    eyebrow: "Education hub",
    intro: "The pelvic floor is a group of muscles that supports you every day. Education often focuses on strengthening, but some people experience tension instead. This hub explains how the pelvic floor works and what pelvic health physiotherapists do.",
    outline: ["Pelvic floor anatomy and function", "Tension and relaxation", "Common misconceptions about Kegels", "What pelvic physiotherapy involves"],
    relatedLessons: ["pelvic-floor-function", "relaxation-vs-strengthening", "kegel-misconceptions", "pelvic-physio-explained"],
    relatedArticles: ["pelvic-floor-tension-explained", "what-is-pelvic-physiotherapy"],
    theme: "sage",
  },
  {
    slug: "vaginismus",
    title: "Vaginismus",
    metaTitle: "Understanding vaginismus",
    metaDescription: "Shame-free education about vaginismus, how it is described, and the kinds of care professionals may discuss.",
    eyebrow: "Education hub",
    intro: "Vaginismus is a term used when involuntary muscle responses make penetration difficult or painful. It is not your fault and it is not 'all in your head'. This hub explains the term and how professionals approach it.",
    outline: ["What vaginismus describes", "The body's protective responses", "Approaches professionals may discuss", "Dilator education and when it applies"],
    relatedLessons: ["fear-and-anticipation", "what-are-vaginal-dilators", "pelvic-physio-explained"],
    relatedArticles: ["understanding-vaginismus", "vaginal-dilators-introduction"],
    theme: "cream",
  },
  {
    slug: "pleasure",
    title: "Pleasure & body awareness",
    metaTitle: "Pleasure and body awareness without pressure",
    metaDescription: "Adult, consent-centred education about sexual response, sensation and pleasure — without goals or performance pressure.",
    eyebrow: "Education hub",
    intro: "Pleasure is personal, varied and never a test. This hub offers adult, consent-centred education about sexual response, sensation and body awareness — with no goals you need to reach.",
    outline: ["Understanding sexual response", "Desire and arousal", "Sensation and body awareness", "Pleasure without penetration"],
    relatedLessons: ["female-sexual-response", "desire-vs-arousal", "positive-neutral-uncomfortable", "pleasure-without-penetration"],
    relatedArticles: ["reduced-sexual-pleasure", "understanding-genital-sensation"],
    theme: "plum",
  },
];

export function getHub(slug: string): Hub | undefined {
  return hubs.find((h) => h.slug === slug);
}

/** "What brings you here?" cards. Navigation uses plain paths; selections are never tracked. */
export const entryCards = [
  { label: "Sex feels painful", href: "/learn/painful-sex" },
  { label: "Penetration is uncomfortable", href: "/learn/vaginismus" },
  { label: "I experience vulvar burning or discomfort", href: "/learn/vulvodynia" },
  { label: "My pelvic floor feels tense", href: "/learn/pelvic-floor" },
  { label: "I struggle to experience pleasure", href: "/learn/pleasure" },
  { label: "I feel disconnected from my body", href: "/learn/pleasure" },
  { label: "I want to understand my symptoms", href: "/learn" },
  { label: "I want to improve intimacy", href: "/learn/painful-sex" },
];
