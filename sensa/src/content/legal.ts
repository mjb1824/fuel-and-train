import { brand } from "@/config/brand";

/**
 * DRAFT legal documents. Plain-language starting points prepared for review by
 * qualified legal counsel in each launch jurisdiction. They do not claim GDPR,
 * HIPAA or any other regulatory compliance.
 */
export interface LegalDoc { slug: string; title: string; updated: string; sections: { h: string; p: string[] }[] }

const n = brand.name;

export const legalDocs: LegalDoc[] = [
  {
    slug: "privacy", title: "Privacy policy", updated: "Draft — December 2026",
    sections: [
      { h: "Our approach", p: [`${n} concerns intimate health and sexuality, so we treat your information as highly sensitive. We collect as little as we can, we never sell personal data, and optional health-related information is only stored with your separate, explicit consent.`] },
      { h: "What we collect", p: ["Account information: email address, optional display name, and confirmations you give (age, terms).", "Preferences: how and when you like to learn.", "Learning activity: lessons you open, save or complete, so you can resume and see your progress.", "Optional health-related information, only with separate consent: interests and experience you select during setup, and optional check-ins. Stored separately from your account information.", "Billing: handled by our payment processor. We never receive or store full card details."] },
      { h: "What we never do", p: ["Send symptom selections, health-related answers, check-ins, sexual preferences, relationship information or identifiable viewing history to advertising platforms or generic analytics services.", "Install advertising pixels or session-recording tools.", "Use your health information for advertising or marketing segmentation.", "Share any of your information with a partner you invite."] },
      { h: "Analytics", p: ["We count anonymous, aggregate events (for example, how many people visited the pricing page today) without cookies or identifiers. We do not record which lessons any individual views in analytics."] },
      { h: "Your rights and controls", p: ["In your account you can: download all your data, change or erase optional health-related information, withdraw consent, clear your viewing history, and permanently delete your account.", `You can also contact ${brand.privacyEmail}. Depending on where you live you may have further rights, including to complain to a data protection authority.`] },
      { h: "Retention", p: ["We keep account data while your account is open. Deleting your account erases it, except billing records we are legally required to keep, which are retained without a link to you. [Retention periods to be confirmed with counsel.]"] },
      { h: "Processors and transfers", p: ["[To be completed after vendor due diligence: hosting, database, authentication, email, payments, video. Each vendor will be assessed for health-data handling, contractual terms and international transfer safeguards before use.]"] },
      { h: "Controller", p: [`${brand.legalEntity}. [Registered address, representative and DPO details to be added.]`] },
    ],
  },
  {
    slug: "terms", title: "Terms and conditions", updated: "Draft — December 2026",
    sections: [
      { h: "About the service", p: [`${n} provides educational content and wellbeing resources for adults aged 18 and over. It is not a medical service and does not diagnose, treat or replace professional care. Please read our medical disclaimer.`] },
      { h: "Your account", p: ["Keep your password secure. You can sign out of all devices and delete your account at any time."] },
      { h: "Membership, renewal and cancellation", p: ["Paid memberships renew automatically at the price shown at purchase until cancelled. We send a reminder before annual renewals.", "You can cancel at any time from your account. Cancellation takes effect at the end of the paid period, and access continues until then.", "Founding-member offers state their first-period price and renewal price before purchase.", "[Withdrawal rights, refund policy and jurisdiction-specific consumer terms to be finalised with counsel.]"] },
      { h: "Acceptable use", p: ["Do not share your account, copy or redistribute content, or attempt to access other people's information."] },
      { h: "Content", p: ["Content is written and reviewed by qualified professionals before publication and reviewed periodically. You can report any concern from each lesson."] },
      { h: "Liability and governing law", p: ["[To be drafted by counsel for each launch jurisdiction.]"] },
    ],
  },
  {
    slug: "medical-disclaimer", title: "Medical disclaimer", updated: "Draft — December 2026",
    sections: [
      { h: "Education, not medical advice", p: [`${n} provides general educational information. It does not provide medical advice, diagnosis or treatment, and it cannot assess your individual situation.`, "Always seek the advice of a qualified healthcare professional about symptoms, diagnosis and treatment. Never ignore professional advice or delay seeking it because of something you have read on " + n + "."] },
      { h: "Exercises and techniques", p: ["Any exercise, movement, massage or dilator education is general information reviewed by qualified professionals. It is not a prescription. Stop if anything causes pain or distress, and ask a professional whether it is appropriate for you. Discomfort is never something you are expected to endure."] },
      { h: "No guarantees", p: [`${n} does not promise recovery or any particular outcome. Progress in the app reflects engagement with educational content, not clinical improvement.`] },
      { h: "Emergencies", p: ["If you have severe pain, heavy bleeding, fever, or feel unsafe, contact your local emergency services or seek urgent medical care."] },
    ],
  },
  {
    slug: "cookies", title: "Cookie preferences", updated: "Draft — December 2026",
    sections: [
      { h: "Strictly necessary cookies only", p: [`${n} uses only strictly necessary cookies: a secure session cookie that keeps you signed in, and cookies our authentication provider requires. These cannot be switched off because the service cannot work without them.`] },
      { h: "No tracking cookies", p: ["We do not use advertising, social-media or cross-site tracking cookies, and our anonymous page counting does not use cookies. That is why there is no consent banner: there is nothing optional to consent to.", "If we ever propose optional cookies, they will be off by default and you will be able to choose here."] },
    ],
  },
  {
    slug: "accessibility", title: "Accessibility statement", updated: "Draft — December 2026",
    sections: [
      { h: "Our commitment", p: [`We aim for ${n} to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA.`] },
      { h: "What we have built in", p: ["Keyboard navigation with visible focus and a skip link.", "Semantic headings, landmarks and labelled form fields with clear error messages.", "Captions, transcripts and adjustable playback speed on lessons.", "Respect for reduced-motion settings.", "Colour contrast checked against AA thresholds.", "Layouts that work from small phones to large screens and at 200% zoom."] },
      { h: "Known limitations", p: ["Lesson media are currently placeholders; captions and transcripts will be produced with each recording.", "A formal audit with assistive-technology users has not yet been completed. [Planned before launch.]"] },
      { h: "Feedback", p: ["If something is hard to use, please tell us via the contact page (topic: Accessibility). We aim to respond within five working days."] },
    ],
  },
];
