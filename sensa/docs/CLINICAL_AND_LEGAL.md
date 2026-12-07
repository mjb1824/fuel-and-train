# Outstanding clinical, legal and regulatory requirements

SENSA was built to avoid inventing medical protocols, repetitions, frequencies, success rates, references,
credentials or testimonials. Everything below must be completed by qualified people before launch.
Nothing in this repository is a claim of compliance with any law or standard.

## Clinical
- [ ] Recruit and contract experts (gynaecology, pelvic health physiotherapy, clinical psychology, sex therapy,
      pain science); verify each credential against the issuing register; publish financial disclosures.
- [ ] Clinical lead to approve the governance policy: review scope per role, conflict-of-interest rules,
      12-month periodic review interval (`REVIEW_INTERVAL_MONTHS`), and urgent-withdrawal procedure.
- [ ] Write and clinically review every lesson; add real references (verified by the reviewer).
- [ ] Define safety prerequisites, contraindications and red-flag signposting for exercise demonstrations,
      dilator education and internal-technique content; decide which content requires individual assessment.
- [ ] Review onboarding questions, suggestion rules (`src/content/onboarding.ts`) and check-in wording.
- [ ] Review the "when to seek help" and crisis/support resources per country.
- [ ] Decide whether translated clinical content needs review by clinicians in that language.

## Regulatory
- [ ] Obtain a regulatory opinion on whether any feature could qualify as a medical device/software as a medical
      device (e.g. EU MDR, UK MHRA, US FDA) — keep features educational and avoid diagnostic or treatment claims.
- [ ] Review all marketing copy for health claims under advertising rules in each market.

## Privacy & data protection
- [ ] DPIA covering special-category (health/sex-life) data; lawful basis and explicit-consent wording.
- [ ] Records of processing; DPAs with Supabase, Vercel, Stripe, Resend, video provider; international transfer
      assessment; data residency choice.
- [ ] Retention schedule (accounts, audit logs, payments, support requests, outbox) and automated deletion.
- [ ] Breach response plan; DPO / EU representative if required.
- [ ] Final privacy policy and cookie notice (drafts in `src/content/legal.ts`).

## Legal & commercial
- [ ] Final terms of service, medical disclaimer, accessibility statement (drafts provided).
- [ ] Subscription law review: renewal notices, cancellation, withdrawal right/cooling-off, founding-offer renewal
      disclosure, price-change notice, VAT/sales tax.
- [ ] Age verification approach (currently self-declared 18+).
- [ ] Contributor agreements: IP assignment/licence, review liability, indemnity, insurance.
- [ ] Trademark clearance for the brand name and logo.
- [ ] Consent and release process for any future personal stories.
