# Website changelog

## Unreleased — newsletter panel in the footer

- Give the newsletter signup its own dark panel across the footer, above the links, with Join inside the email box and a larger consent box. Wording and signup behaviour are unchanged.

## Unreleased — second fix batch

- Bring back the moving “Featured on & listed in” strip on the homepage, replacing the still grid from 24 December.
- State paid founder services correctly in the Terms, and add an “On this page” list to Terms, Privacy and Beta tester consent.
- Remove the floating Contact button from admin, dashboard, settings and submit pages.
- Tidy phone layouts: startup profile buttons and tabs, journal categories, tool links, journal covers, admin menu button and editor toolbar.
- Refresh the FAQ, simplify search results, hide repeated category labels, and show 0 instead of a negative total on listing cards. Profiles and the leaderboard keep the true number.
- Redirect `/admin` and `/categories/:slug` to their real pages.
- Admin: bulk actions sit above the list and only when it has items, comment tabs show counts, journal posts are ordered by date with unpublish and delete under More, and free review time is a number of working days. The maintenance switch is gone because nothing used it.
- Order categories A to Z with Other last, and explain what a first draft needs before it can be saved.

## Unreleased — Startup Wall on one screen

- Fit the whole Startup Wall on one screen without scrolling. Every tile shrinks as more startups join. Startups with an active paid placement, and 24-hour spotlights, get a much larger tile in the middle. The floating Contact button is hidden on this page so it does not cover startups.

## Unreleased — comment dates and lighter public pages

- Show comment and founder update dates in India time on the server and in the browser, so a date no longer changes as the page loads.
- Load the account menu code only for signed-in visitors.

## Unreleased — navigation on laptop screens

- Show the full top navigation from 960px wide instead of 1280px, so laptops keep it with a browser sidebar, a smaller window or 125% zoom. Below 1100px the account button shows only the photo or initial.

## Unreleased — listing edits in admin

- Let admins correct the text, category, stage, city and founding year of a published listing from Startups in admin. The earlier text is kept, and an edit waits if the founder has changes in review. Adds the `StartupStaffEdit` table.

## Unreleased — newsletter signup without a challenge

- Remove the Cloudflare Turnstile challenge from newsletter signup in the footer and on the register page. Email confirmation and request limits stay. Comments, contact and beta requests keep Turnstile.
- Shorten the footer consent label to “Yes, send me The Anshkosh Signal”.

## Unreleased — visitor monitoring and first sources

- Report page speed and browser errors to Grafana Faro in production, without query strings, account ids or email addresses. Off until `NEXT_PUBLIC_FARO_URL` is set before a build.
- Save the first referring site and campaign tags with each new account, for counting which channels bring founders. Included in account downloads and deleted with the account.

## Unreleased — public site audit fixes

- Match homepage ranks to the leaderboard, and sort Discover and category pages by the same signal total the cards show.
- Show the site's own page for missing startups, still with a real 404 and noindex.
- Send signed-out visitors who choose "List your startup" to account creation. Links to a saved draft still go to login.
- Label the free review time where founders submit, and remove the bare setting from Pricing, FAQ and Launch Support.
- Keep empty categories out of search results and the categories page. Put page titles and social tags in the head for every visitor, with a 1200×630 JPEG share image.
- Name startup logos for screen readers, stop reading vote totals twice, keep loading words out of page text, and space out joined labels.
- Cut founder story links and descriptions between words, and mark links in founder content as nofollow.
- Describe comment checks the same way everywhere: automated first, with people reviewing flagged comments.
- Show search on the homepage and both dates on journal cards.
- Use one page title pattern, "Page — Anshkosh", and show category names without emoji.
- Show the price of each item in the Launch Bundle, and move the free founder call out of the paid services.
- Link a repeated address once per founder story, and ask founders to disclose paid or promotional posts.

## Unreleased — default admin session

- Remember the verified default admin account for 30 days with daily renewal. Other accounts retain the seven-day policy. Sign-out still revokes the session immediately.

## Unreleased — loading states and invitations

- Add route-specific loading placeholders and remaining-day paid placement badges.
- Add personal invitation links and verified signup counts without rewards.


## Unreleased — connected founder tools

- Add private per-startup tool drafts, shared profile details, directory tracking links and Indian directory options.
- Add pitch voice controls, MVP sorting and duplication, and a runway cash inflow scenario.


## Unreleased — admin review controls

- Add bulk moderation, admin search, account controls, Wall scheduling and drag reordering. Show queue counts and the daily AI budget.


## Unreleased — dependency gate review

- Patch typography's selector parser to 6.1.6 and remove its exception. Review the newly reported picomatch advisory with an exact-version tooling exception expiring 25 November 2026; no patched upstream release exists. Remove the obsolete braces exception. New, critical, changed-version and expired findings still fail CI.

## Unreleased — verification email

- Remove public verification resend links and require a session for direct resend requests. Signing in with the correct password sends a new link for an unverified account, subject to a 60-second cooldown. Registration and sign-in verification links return users to sign-in and explain how to recover from an expired link.

## Unreleased — staff two-factor follow-ups

- Apply the staff two-factor rules to Better Auth's own admin API (`/api/auth/admin/*`). An admin session that skipped the code, or an admin who has not enrolled, could previously call set-role, set-user-password, impersonate-user and similar endpoints directly.
- Require a two-factor verified session to create backup codes, read the authenticator secret or turn two-factor off.
- Key Better Auth's sign-in rate limits on nginx's `X-Real-IP` so visitors arriving with a multi-hop `X-Forwarded-For` no longer share one bucket.
- Keep photo upload inputs disabled until the page is interactive, so a photo chosen early is not dropped; the browser journey now waits for the input before choosing a file.
- Keep the two-factor setup and code forms disabled until the page is interactive. The browser journey's admin sign-in now waits for each page's heading instead of the address bar, which could briefly show the dashboard before the redirect to setup.

## Unreleased — admin API 2FA gate

- Require a 2FA-verified admin session for Better Auth's built-in `/api/auth/admin/*` endpoints (set-role, impersonate-user, set-user-password, ...), so a Google or pre-enrollment admin session cannot bypass the admin-page 2FA gate through the API.

## Unreleased — staff two-factor authentication

- Require Google Authenticator (TOTP) two-factor authentication for admins: admins without it are sent to a setup page and cannot use admin pages or actions until they enroll. Reviewers can turn it on from `/admin/security`.
- Add a code step to admin sign-in (`/admin/login/verify`) with single-use backup codes and no trusted-device skip. Google sign-in and older sessions cannot open `/admin` for accounts with 2FA on.
- Let admins reset another staff member's two-factor from the Admins page, with an audit record; add `scripts/reset-two-factor.ts` for break-glass recovery.
- Database: `User.twoFactorEnabled`, `Session.twoFactorVerified`, `TwoFactor` and `AdminTwoFactorResetAudit` (migration `20261109120000_staff_two_factor`).

## Unreleased — Startup Wall redesign

- Replace the sparse bento grid with a dense, colorful, pixel-inspired startup mosaic. Show startup names/categories and fall back to a startup monogram if its image fails.

## Unreleased — white email logo header

- Render the full logo header as a white image band in application email templates and the operations alert renderer so dark-mode clients are less likely to recolor it.

## Unreleased — founder signup continuity

- Preserve the validated startup-submission destination from login through registration and email verification.
- Preselect founder mode only for the explicit `/startup/new` path, explain the choice, and keep the default off for other registrations.
- Add focused return-path and signed-out browser regressions; align account and product documentation with the behavior.

## Unreleased — pilot positioning and leaderboard clarity

- Replace "under construction" and "before launch" claims with accurate early-access pilot language for startups at different stages.
- Describe the leaderboard as net votes plus capped points for founder publishing days, approved community participants, and participants with founder replies; state that these are participation signals, not verified demand or traction. Clarify exact point maxima, dense tie ranks, and the total Discover count; add a direct free-tools CTA and clarify planned directory-support status.
- Correct the directory's no-database fallback and align page metadata, footer, About copy, product docs, and `llms.txt` with the live pilot.

## Unreleased — approved comment notifications

- Queue a retryable founder email when a visitor comment is approved and published; keep pending and rejected comments out of email.
- Add an on-by-default, opt-out approved-comment alert preference and include only the public commenter name and approved text in the message.

## Unreleased — loading performance

- Preserve real HTTP 404 responses for missing journal articles by removing the
  inherited journal loading boundary; add HTTP status regression coverage for
  missing public detail routes. The first candidate was safely stopped before
  traffic switched when the existing production SEO check caught this issue.

- Reuse public signal aggregates by database snapshot while preserving immediate
  committed visibility/vote changes, scheduled eligibility and private viewer state.
- Stream home rankings, fetch only five homepage profiles, share metadata reads,
  add public-list skeletons and paginate startup updates three at a time.
- Defer Kosh's animation library, prioritize/compress the hero, cache category
  labels briefly and remove the redundant uuid types stub.
- Add Lighthouse reports and a manual HTTP/2 helper. HTTP/2 was enabled and
  independently verified on 26 October while application release `c29766ce`
  stayed live; CDN/DNS/pool settings are unchanged. Application changes still
  require the normal reviewed release path. See `docs/wiki/engineering/Performance.md`.

## Unreleased — moderation controls

- Expand comment review with status filters, search, pagination, restore and hide controls.
- Allow reviewers to temporarily or permanently ban ordinary accounts only from a comment linked at submission to a verified account; keep staff roles and general account/session management protected.
- Add comment-only email blocks for verified identities, with keyed hashes, reason, expiry and a reversible staff list. Anonymous unverified addresses cannot be blocked from a comment.
- Add review queue counts and enforce verified, non-banned staff access at the admin layout.

## Unreleased — AI content moderation

- Add durable Cloudflare Workers AI text checks for new comments, founder replies, public journal revisions and startup updates.
- Allow blunt negative product feedback to publish after a safe AI check; hold possible threats, personal abuse and profanity even if AI returns safe. Warn commenters while writing and after submitting flagged language.
- Catch explicit physical threats to people or property, including fixture damage phrased without profanity.
- Refresh compatible lockfile patches for body-parser, fast-uri and zod advisories.
- Keep private drafts out of AI; hold unsafe, malformed, unavailable and image/video submissions for human review. Public journals retain editorial approval.
- Add a shared 100-request UTC daily cap, exact-content race protection, pending update visibility, staged replies, human publication overrides and privacy disclosures.
- Preserve existing published records and scoring weights; Cloudflare Workers remains Free. Activation requires a scoped server credential and normal release approval.

## Unreleased — moderation visibility prerequisite

- Add an approved status default for startup updates and exclude non-approved updates from public profiles, cards, update helpers and activity counts. Existing content and new writes remain approved as before.
- This visibility-only release must deploy before AI moderation, so automatic rollback of the AI release cannot expose pending/rejected updates. No AI jobs, credentials or paid services are enabled.

## 23 October 2026 — legacy campaign indexing fix

- Permanently redirect the old Cane Theory campaign URL to its current startup
  profile, preserving query parameters. Keep absent legacy demo URLs as 404s.
- Record Search Console evidence and add an HTTP routing regression check.
- Update Next.js and its matching lint package to 16.4.2 to clear newly reported
  critical/high Next.js advisories blocking the required release gate.

## Unreleased — Jerry's founder-tools and website QA

- Remove device-only tool drafts at sign-out; protect loading and account changes,
  make clearing persist, and explain storage consistently.
- Correct manual MVP grouping, pitch grammar/formats, all-zero runway guidance,
  filenames, website formatting, tracker duplicates and optional outreach URLs.
- Link dashboard cards to profile-prefilled launch kits; keep reuse explicit.
- Return protected-page logins to safe local paths; add signup/favicon redirects,
  verification resend and visible signup/settings navigation.
- Keep the phone cookie notice clear of forms; improve mobile search and filters.
- Add startup-edit review, remove redundant recovery, require explicit reply edits
  and deletion confirmation, and align emoji limits between client and server.
- Correct section tabs, founder-mode feedback/Undo lifetime, singular wording,
  journal-cover loading feedback and search's signal breakdown.


## 22 October 2026 — account data controls

- Add account-data JSON download and permanent account deletion in settings,
  each protected by a separate single-use emailed confirmation code.
- Require a final DELETE confirmation, revoke all sessions and remove owned
  startup/journal records atomically. Staff closure uses a handover contact.
- Block queued upload links and retry storage removal durably. Keep password,
  provider tokens and other people's private records out of downloads.
- Explain separate records, device drafts and retained backup copies explicitly.
- Confirm completed deletion on a public receipt after revoking account sessions.

## 22 October 2026 — CSP and private account settings

- Enforce a fresh script nonce on HTML responses, while retaining CAPTCHA,
  approved video embeds, image editing and the PDF download sandbox.
- Add an optional private date of birth, including validation and removal.
- Add a prominent password shortcut in settings and an email-password setup
  path for Google-only accounts. Keep current-password verification and revocation
  of other sessions in the existing auth service.
- Label profile-save times explicitly in IST.
- Remove the duplicate founder-mode section from settings. Group profile,
  private personal details and notifications, with responsive section links.
  Password controls come before email changes and signing out other devices.

## 22 October 2026 — dashboard founder-mode placement

- Move the founder-mode switch beside the dashboard welcome heading, showing
  only the switch and “Founder mode On/Off.” Stack it below the greeting on phones.
- Default new registrations to founder mode off, with an unchecked signup opt-in.
  Preserve existing preferences and the full explanatory control in profile settings.

## 22 October 2026 — test-tooling security patch

- Upgrade Vitest and its matching coverage package to 4.1.12 to remove two
  mocker advisories newly reported by the release audit. Keep the dependency
  policy and existing reviewed exceptions unchanged.

## 22 October 2026 — site review polish

- Show combined vote and activity signals on public startup cards, profiles and
  the founder dashboard using the existing scoring rules.
- Refresh Discover cards with problem statements, latest updates, sorting and
  counts; show featured startups in the carousel without repeating them in the grid.
- Improve contrast, responsive account navigation and reduced-motion behavior;
  show the shortened homepage curtain once per browser session.
- Simplify dashboard cards and startup deletion, add founder mode with Undo to
  settings, and redirect signed-in login/register visits to the dashboard.
- Remove the footer newsletter form and listing note. The existing journal
  newsletter-anchor follow-up remains recorded in Content-and-SEO.md.

## Unreleased — founder visibility and account controls

- Hide all owned startup listings, direct pages, old-slug redirects, previews,
  search/sitemap/category entries and rankings when founder mode is off.
- Apply the same rule to linked founder stories, public decks and public
  comment/vote/beta signup actions. Keep owner/reviewer management access.
- Explain visibility in settings. Restore previous approved visibility when
  founder mode is enabled again, without changing saved data or review status.
- Move the founder-mode switch to the dashboard with automatic saving.
- Expand profile settings with an owned profile photo, bio, location, website,
  real email-delivery preferences, verified email changes, password changes and
  other-device sign-out. Keep verification/recovery and newsletter consent separate.
- Avoid route refreshes after draft-only saves and cancel background team reads
  when leaving a wizard step, preserving newly entered fields and features.

## 21 October 2026 — account settings and submission recovery (PR #46)

- Enable profile settings for every signed-in account, with name editing, email
  status and a saved founder mode preference. Founder mode defaults on; members
  and backers can disable it at registration or in settings.
- Provide a community dashboard with founder mode off, preserving existing work
  and account permissions. Add profile/settings and logout links across navigation.
- Rehydrate owned startup drafts, persist each Next, show feature-level errors,
  clear stale errors and saved-state warnings, and review the complete submission.
- Explain startup allowances/review status, correct founder headings/countdown,
  improve sentence-style pitches and show owner reply links/CAPTCHA guidance.
- Separate browser tool drafts by account and remove public waitlist wording.
- Update Vite and its compatible tooling dependencies to clear newly reported
  development dependency advisories. Existing reviewed advisory exceptions remain.

Earlier releases are recorded in Git history and
`docs/wiki/operations/Site-Swarm-Bugfixes-2026-10-20.md`.
