# Batch 3 review report

Code changes remain in draft. The Hitchens listing was updated through the authorized staff editor and verified on its public page. No code deployment was made.

| Item | Status | Result |
|---|---|---|
| C1 | Fixed | Updated only Hitchens through the staff editor. Verified launch stage, overview, traction and both store URLs on the public page. Clickable store links are included in the site draft; the current live page displays them as text. Do not run the guarded script on the already updated listing. |
| H1 | Fixed | Constrained the editor toolbar and added a loading skeleton. Signed-in browser verification remains pending. |
| H2 | Partly fixed | New logs capture identity and item snapshots and readable edits. Historical missing names cannot be recovered; live test-story removal remains unverified. |
| H3 | Partly fixed | Approval places eligible profiles, and staff can see unassigned profiles. Explicit founder withdrawals are respected. Live counts and named profiles remain unverified. |
| H4 | Fixed | FAQ answers and matching JSON-LD are present in server-rendered HTML. Google Rich Results Test remains unverified. |
| M1 | Fixed | Animated digits are hidden from assistive technology. |
| M2 | Fixed | Repeated links are hidden from keyboard and screen readers, with neutral icons and motion preferences respected. |
| M3 | Fixed | Explained each bundle component using the linked [Payhip bundle](https://payhip.com/b/g5MGy), [Founder Kit](https://payhip.com/b/Tma2R) and [Pilot Pack](https://payhip.com/b/adZH9) descriptions. Prices and purchase links are unchanged. |
| M4 | Fixed | Privacy names Calendly and Cloudflare Turnstile and describes their roles. |
| M5 | Fixed | Preserved the headline with a space between sentences. |
| L1 | Fixed | Competition ranking skips tied positions and leaves nonpositive scores unranked. |
| L2 | Fixed | Private journal and dashboard links are in the account menu. |
| L3 | Fixed | Logout has a name and tooltip. The logout page now requires an explicit button press before the existing sign-out action. |
| L4 | Fixed | Spotlight names can wrap to two lines. |
| L5 | Fixed | Clarified category descriptions and display them in the category picker. No categories were merged. |
| LG1 | Partly fixed | Added named grievance contact and qualified deadlines. Operational coverage and officer details need confirmation. |
| LG2 | Partly fixed | Added data, purpose and retention table. Some periods require confirmation. |
| LG3 | Partly fixed | Added rights and nomination wording, self-service withdrawal, and account export including founder workspace drafts. Operational rights handling still needs confirmation. |
| LG4 | Partly fixed | Named known integrations and marked processing locations for confirmation. |
| LG5 | Partly fixed | Added breach and retention wording and a gated prospective retention implementation in the legal draft. Production roles, migration and incident procedures require operational review. |
| LG6 | Partly fixed | Added 18+ declarations for new accounts, comments and submissions. Existing accounts are not age verified. |
| LG7 | Partly fixed | Added terms sections and liability cap. Counsel must review enforceability and seller obligations. |
| LG8 | Partly fixed | Standardized city and email. Legal operator identity and registered address remain unconfirmed. |
| LG9 | Fixed | Added analytics choice, footer controls and opt-in gates for first-source tracking and Faro. Production payload verification remains pending. |
| LG10 | Partly fixed | Aligned dates and notices and versioned beta consent. Counsel review and operational fixes remain required. |

## Independent review

Astra 6.3 reviewed Privacy, Terms and Beta Consent against Indian primary sources and application code. It identified inaccurate local-only draft claims, incomplete grievance wording, outdated consent versioning and unverified retention and provider facts. The draft corrects wording and consent versioning. It flags remaining statutory preservation, withdrawal, export, incident response, language access, seller terms and operator identity issues. See the full review in the legal PR under `docs/reviews/astra-legal-review-20261230.md`.

## Rinu and counsel

Rinu confirmed Hyderabad, India and the name and grievance contact at hello@anshkosh.com. The draft avoids specifying a legal business structure pending confirmation. Confirm provider processing locations and retention periods for contact messages, Faro and Calendly. Confirm actual security, retention, breach and grievance procedures and seller refund terms. The draft [response procedure](../runbooks/privacy-grievance-incident.md) still needs assigned coverage and a tested escalation route. Counsel should assess the operator's legal capacity, whether a fuller business address is required, and the liability cap and jurisdiction before publication. Update the registered office address when available.

Phone and desktop homepage previews were checked at 500 and 1366 px. Browser scroll width matched the document client width at both sizes. Authenticated editor, moderation, live Wall counts and production listing checks require a suitable test environment.
