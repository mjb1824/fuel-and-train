/**
 * Provisional commercial configuration. These values seed the `subscription_plans`
 * table; once the database exists, administrators edit plans in /admin/plans.
 * Amounts are in minor units (cents).
 */
export type PlanInterval = "year" | "month" | "none";

export interface PlanSeed {
  id: string;
  name: string;
  interval: PlanInterval;
  amountMinor: number;
  currency: string;
  active: boolean;
  /** A genuine, limited founding campaign. Renewal price must be disclosed. */
  founding: boolean;
  renewsAtMinor?: number;
  description: string;
  features: string[];
  sortOrder: number;
}

export const freeFeatures = [
  "Public educational articles (once clinically reviewed)",
  "Selected introductory lessons",
  "Short previews of expert lectures",
  "Basic content discovery",
  "Selected partner education",
  "Information about finding professional support",
];

export const premiumFeatures = [
  "All approved learning programs, including the 12-week journey",
  "The complete video and guided-audio library",
  "All expert masterclasses",
  "Personal routine builder and saved resources",
  "Optional, private progress tools",
  "Partner Academy and partner invitation",
  "Newly released content as it is approved",
];

export const planSeeds: PlanSeed[] = [
  {
    id: "premium-annual",
    name: "Premium — annual",
    interval: "year",
    amountMinor: 12900,
    currency: "eur",
    active: true,
    founding: false,
    description: "Full access for 12 months. Renews yearly at the same price unless you cancel.",
    features: premiumFeatures,
    sortOrder: 1,
  },
  {
    id: "premium-monthly",
    name: "Premium — monthly",
    interval: "month",
    amountMinor: 1900,
    currency: "eur",
    active: true,
    founding: false,
    description: "Full access, billed monthly. Cancel any time; access continues to the end of the period.",
    features: premiumFeatures,
    sortOrder: 2,
  },
  {
    id: "founding-annual",
    name: "Founding member — first year",
    interval: "year",
    amountMinor: 7900,
    currency: "eur",
    active: false,
    founding: true,
    renewsAtMinor: 12900,
    description:
      "A limited founding-member price for the first year only. Renews at the standard annual price unless you cancel; we remind you before renewal.",
    features: premiumFeatures,
    sortOrder: 0,
  },
];

export function formatPrice(amountMinor: number, currency: string, locale = "en"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: amountMinor % 100 === 0 ? 0 : 2,
  }).format(amountMinor / 100);
}
