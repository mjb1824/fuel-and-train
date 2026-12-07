/**
 * Feature flag defaults. Seeded into the `feature_flags` table and editable by
 * super admins in /admin/flags. Phase 3 features stay off until product,
 * clinical and regulatory validation is complete.
 */
export const featureFlagSeeds = [
  { key: "monthly_plan", enabled: true, description: "Offer the monthly premium plan at checkout." },
  { key: "founding_offer", enabled: false, description: "Show the founding-member offer. Only for a genuine, time-limited campaign." },
  { key: "personal_stories", enabled: false, description: "Show the personal stories section. Keep off until real, consented stories are approved." },
  { key: "partner_access", enabled: true, description: "Let premium members invite a partner to the Partner Academy." },
  { key: "routine_builder", enabled: true, description: "Personal routine builder in the member app." },
  { key: "wellbeing_checkin", enabled: true, description: "Optional self-reported wellbeing check-in (requires separate consent)." },
  { key: "interactive_anatomy", enabled: false, description: "Phase 3: interactive anatomy. Needs original, medically reviewed illustrations." },
  { key: "body_map", enabled: false, description: "Phase 3: private body awareness map. Needs privacy and clinical review." },
  { key: "community", enabled: false, description: "Phase 3: moderated community. Must stay off until moderation is operational." },
  { key: "expert_portal", enabled: true, description: "Expert contributor portal for review and drafting." },
] as const;

export type FeatureKey = (typeof featureFlagSeeds)[number]["key"];
