/**
 * PLACEHOLDER expert profiles. None of these people exist. Replace each with a
 * contracted expert's verified details before launch; credentials stay
 * `verified: false` until an administrator verifies them in /admin/experts.
 */
export interface ExpertSeed {
  slug: string;
  name: string;
  title: string;
  specialty: string;
  country: string;
  bio: string;
  credentials: string[];
  disclosures: string;
  theme: "lavender" | "sage" | "terracotta" | "plum" | "cream";
}

export const expertSeeds: ExpertSeed[] = [
  {
    slug: "placeholder-gynecologist",
    name: "Gynecologist (placeholder profile)",
    title: "Gynecologist with a focus on vulvar health",
    specialty: "Gynecology",
    country: "To be confirmed",
    bio: "This profile is a layout placeholder. A contracted gynecologist will present lessons on vulvar anatomy, diagnosis pathways and preparing for appointments, and review related content within their scope.",
    credentials: ["Medical qualification — to be verified", "Specialist registration — to be verified"],
    disclosures: "Financial relationships will be disclosed here once the expert is contracted.",
    theme: "lavender",
  },
  {
    slug: "placeholder-pelvic-physiotherapist",
    name: "Pelvic health physiotherapist (placeholder profile)",
    title: "Pelvic health physiotherapist",
    specialty: "Pelvic health physiotherapy",
    country: "To be confirmed",
    bio: "This profile is a layout placeholder. A contracted pelvic health physiotherapist will develop and review pelvic floor, movement, massage and dilator education.",
    credentials: ["Physiotherapy registration — to be verified", "Pelvic health postgraduate training — to be verified"],
    disclosures: "Financial relationships will be disclosed here once the expert is contracted.",
    theme: "sage",
  },
  {
    slug: "placeholder-clinical-psychologist",
    name: "Clinical psychologist (placeholder profile)",
    title: "Clinical psychologist working with persistent pain",
    specialty: "Clinical psychology",
    country: "To be confirmed",
    bio: "This profile is a layout placeholder. A contracted clinical psychologist will present education on pain-related anxiety, coping with uncertainty and self-compassion.",
    credentials: ["Psychology licence — to be verified"],
    disclosures: "Financial relationships will be disclosed here once the expert is contracted.",
    theme: "terracotta",
  },
  {
    slug: "placeholder-sex-therapist",
    name: "Certified sex therapist (placeholder profile)",
    title: "Certified sex therapist",
    specialty: "Sex therapy",
    country: "To be confirmed",
    bio: "This profile is a layout placeholder. A contracted, certified sex therapist will lead the pleasure, intimacy and partner education collections.",
    credentials: ["Sex therapy certification — to be verified"],
    disclosures: "Financial relationships will be disclosed here once the expert is contracted.",
    theme: "plum",
  },
  {
    slug: "placeholder-pain-researcher",
    name: "Pain researcher (placeholder profile)",
    title: "Researcher in pain neuroscience",
    specialty: "Pain science",
    country: "To be confirmed",
    bio: "This profile is a layout placeholder. A contracted pain researcher will explain how the nervous system processes pain and review pain-science content.",
    credentials: ["Doctoral degree — to be verified", "Academic affiliation — to be verified"],
    disclosures: "Financial relationships will be disclosed here once the expert is contracted.",
    theme: "cream",
  },
  {
    slug: "placeholder-vulvar-dermatologist",
    name: "Vulvar dermatology specialist (placeholder profile)",
    title: "Dermatologist with a vulvar clinic focus",
    specialty: "Vulvar dermatology",
    country: "To be confirmed",
    bio: "This profile is a layout placeholder. A contracted specialist will contribute education on skin conditions that can cause vulvar discomfort and when to seek assessment.",
    credentials: ["Medical qualification — to be verified", "Dermatology specialist registration — to be verified"],
    disclosures: "Financial relationships will be disclosed here once the expert is contracted.",
    theme: "lavender",
  },
];
