export interface CollectionSeed {
  id: string;
  title: string;
  description: string;
  theme: "lavender" | "sage" | "terracotta" | "plum" | "cream";
  audience: "member" | "partner";
}

export const collectionSeeds: CollectionSeed[] = [
  { id: "understand", title: "Understand", description: "Clear explanations of vulvar and pelvic pain, anatomy, and how to prepare for professional care.", theme: "lavender", audience: "member" },
  { id: "breathe-relax", title: "Breathe & Relax", description: "Short guided audio for breathing, grounding and relaxation.", theme: "sage", audience: "member" },
  { id: "pelvic-floor", title: "Pelvic Floor", description: "What the pelvic floor does, why relaxation matters as much as strength, and what physiotherapy involves.", theme: "terracotta", audience: "member" },
  { id: "move", title: "Move", description: "Gentle movement and comfort education, developed with pelvic health physiotherapists.", theme: "sage", audience: "member" },
  { id: "massage-release", title: "Massage & Release", description: "Education about massage as a rehabilitation tool, and when it may not be appropriate.", theme: "plum", audience: "member" },
  { id: "dilator-education", title: "Dilator Education", description: "What dilators are, why a clinician might suggest them, and how to talk about them with a professional.", theme: "cream", audience: "member" },
  { id: "mind-pain", title: "Mind & Pain", description: "How the nervous system processes pain, and how fear, stress and attention interact with it.", theme: "lavender", audience: "member" },
  { id: "sensation", title: "Sensation & Body Awareness", description: "Noticing positive, neutral and uncomfortable sensations without any goal to reach.", theme: "terracotta", audience: "member" },
  { id: "pleasure", title: "Pleasure", description: "Adult, consent-centred education on sexual response, desire and pleasure without pressure.", theme: "plum", audience: "member" },
  { id: "intimacy", title: "Intimacy", description: "Communication, consent and connection beyond penetration.", theme: "terracotta", audience: "member" },
  { id: "partner-academy", title: "Partner Academy", description: "Education for partners: understanding pelvic pain, listening, and support without pressure.", theme: "sage", audience: "partner" },
  { id: "difficult-days", title: "Difficult Days", description: "Gentle resources for days with more discomfort, and when to seek professional assessment.", theme: "cream", audience: "member" },
];
