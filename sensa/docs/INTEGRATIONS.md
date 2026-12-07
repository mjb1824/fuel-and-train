# Integrations

## Video & audio hosting
Media is modelled in `media_assets` (`provider`, `provider_asset_id`, captions, chapters). All seeded assets are
placeholders, and the player shows a simulated timeline with captions from the transcript.
To integrate a provider with signed playback (e.g. Mux, Cloudflare Stream, Bunny Stream):
1. Upload media, store the provider asset id in `media_assets` and set `is_placeholder=false`.
2. Replace the HMAC token in `src/app/api/media/[slug]/route.ts` with the provider's signed-URL/JWT API.
   The route already checks the session and entitlement server-side before issuing a token.
3. Update `MediaPlayer` to fetch `/api/media/<slug>` and load the signed URL (HLS). Keep captions (WebVTT),
   chapters, speed, resume and fullscreen. Disable provider analytics that track individual viewers.
4. Add the provider's domains to the CSP in `next.config.ts`.

## Analytics
Built-in, privacy-preserving counters (`analytics_daily`): anonymous daily counts of allow-listed events,
page views only for public, non-health-hub pages, no user ids, no lesson ids, no cookies, no third-party scripts.
If a product-analytics tool is added later it must be self-hosted or EU-hosted, cookieless or consent-gated,
and must never receive health interests, check-ins, lesson titles in private areas, or URLs under `/app`.
**No advertising pixels.**

## Email
`src/lib/email.ts` sends through Resend; templates are editable in *Admin → Emails* and must remain discreet.

## Translations
Locales are configured in `src/config/i18n.ts` (en enabled; it, es, fr, de, pt, he prepared, he as RTL).
The `translations` table stores per-lesson translations with their own review status. UI strings are currently
English-only inline; extract to message catalogues before enabling another locale, and route translated
clinical content through clinical review in that language.
