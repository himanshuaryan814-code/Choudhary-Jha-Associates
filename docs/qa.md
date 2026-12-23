# Verification record

## Scope

The application was run locally with Node.js 24, real Chromium and bundled media. All automated form requests used a local address with hosted credentials and notifications disabled. No external publication, real enquiry delivery or DNS operation formed part of the work.

## Build and data checks

The production Next.js build and TypeScript check run against the App Router source. The unit suite covers the requested EMI examples, reconciliation to zero, invalid inputs, land conversion, monthly-price filtering, sample integrity, article length and visit validation in India time.

Embedded PostgreSQL (PGlite) runs both migration files twice against fixture Auth and Storage schemas. It checks public draft visibility, slug redirects, unpublishing, role restrictions, private upload visibility, revisions and rate limits. This exercises the SQL policies locally. Hosted Supabase Auth, PostgREST, email and Storage integrations need a staging project with real credentials.

## Routes and screens

The route sweep requests every destination twice, checks HTTP status, one server-rendered H1 and the footer credit. The preview set contains 55 destinations including the 32 public pages, three legal pages, twelve property details, six articles and two videos. The live no-stock set contains 35 public routes. Dynamic fixture URLs return 404 in the live rehearsal. Admin access and the local-only login gate are tested independently.

The viewport checks cover 320 × 568, 390 × 844, 768 × 1024, 1024 × 768, 1440 × 900 and 844 × 390. They render Home and the catalogue, inspect horizontal overflow and capture actual screens. The desktop hero was separately reviewed in Chrome. Phone checks use Chromium emulation. Physical iOS Safari, Android IME behaviour, VoiceOver and TalkBack remain to be checked on devices.

The production baseline serves public pages with an empty catalogue and disables sample URLs and local CMS access. The included CI workflow repeats the checks for future changes.

## External dependencies

- The live Google Places mode, account-specific quotas and attributions need an authorised staging key. Editorial links work without a key.
- The Google listing and individual reviews were resolved during source checks. The aggregate is the client-supplied dated snapshot.
- Real staged email delivery, notification retry, invitation, recovery, session expiry and private bucket access require configured Supabase Auth, Storage and an approved notification receiver.
- The Vercel project, approved domain and GitHub remote were not supplied. The deliverable is a local source repository and an importable project archive.
- Brand, legal, owner, inventory, office contact routing, review permissions and evidence approvals remain with the agency. The film and most preview photographs are representative. No approved portrait, team photographs or authentic private listing material was supplied.

## Completed local journeys

The mobile test filtered Wave City by three bedrooms and a ₹1.25 crore ceiling, found CJ-01, saved it and restored it after refresh. The comparison displayed ₹4 lakh and 120 sq ft. The purchase EMI opened prefilled, its CSV downloaded, and the demonstration visit returned an explicit no-delivery acknowledgement. Monthly rentals, empty results, the 150 gaj conversion, reduced motion, manual carousel navigation and the gallery controls were exercised.

A local editor created an article with a cover upload, autosaved it, opened the phone preview, published and unpublished it. The test checked anonymous access to the cover before and after publication. It also checked homepage updates, alias redirects, property price changes, sold status and logout. The database-policy suite and ten functional tests passed. Build, type and lint checks ran locally.

One 1440 × 900 Chromium production rehearsal on this development machine recorded LCP 3.12 s, CLS 0.00032 and TTFB 49 ms. This LCP sample exceeds the 2.5 s target. The measurement describes one local run, with concurrent development work. No field INP or real visitor performance measurement is available.
