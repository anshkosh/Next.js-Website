# Independent legal review — Anshkosh

**Verdict: Changes required before publication.**

I reviewed the finished working-tree files again at **23:52 IST, 30 December 2026**, including the latest Grievance Officer correction. I checked the legislation against Indian government publications and compared the notices with the relevant application code.

No files edited, commits made, PR opened or deployment performed.

## 1. DPDP commencement verified

This is the most important distinction for the drafts.

| Effective date | Provisions |
|---|---|
| 13 November 2025 | DPDP Act §2, §§18–26, §§35–43, §44(1),(3), and Rules 1–2, 17–21 |
| 13 November 2026 | §6(9), §27(1)(d) and Rule 4 concerning Consent Managers |
| **13 May 2027** | §§3–5, remaining substantive consent provisions, §§7–17, remaining enforcement provisions, §44(2), and Rules 3, 5–16, 22–23 |

**Primary sources:** [Gazette G.S.R. 843(E)](https://egazette.gov.in/WriteReadData/2025/267647.pdf), [DPDP Act 2023](https://www.indiacode.nic.in/bitstream/123456789/22037/1/a2023-22.pdf), [DPDP Rules 2025, G.S.R. 846(E)](https://upload.indiacode.nic.in/showfile?actid=AC_CEN_45_0_00003_2023-22_1763464807080&filename=dpdprules2025.pdf&type=rule), [December corrigendum G.S.R. 892(E)](https://upload.indiacode.nic.in/showfile?actid=AC_CEN_45_0_00003_2023-22_1763464807080&filename=268455.pdf&type=rule). The [December 2026 government implementation update](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2353332&lang=2&reg=48) also confirms 13 May 2027.

The Privacy Notice correctly acknowledges phased commencement. However, several individual statements still present future rights or obligations as presently available.

**IT Act §43A remains applicable until its scheduled omission on 13 May 2027.** The existing 2011 sensitive personal data requirements must therefore be addressed now.

---

## 2. Publication blockers

| Priority | Finding | Required change |
|---|---|---|
| **P0** | 16 unresolved public placeholders | Resolve operator identity, retention periods and processing locations. |
| **P0** | Browser-only planning draft claim contradicts application code | Distinguish standalone browser tools from authenticated, server-saved workspaces. |
| **P0** | Supplied operator address is incomplete | Establish the actual legal operator and applicable business address. |
| **P0** | Deletion and statutory retention potentially conflict | Implement and document applicable retention exceptions before promising deletion. |
| **P0** | Beta withdrawal is materially harder than submission | Provide an effective withdrawal mechanism and correct the current promise. |
| **P1** | Grievance and takedown provisions omit important statutory procedures | Complete the expedited complaint, appeal and periodic-notification arrangements. |
| **P1** | Paid-service terms depend excessively on Payhip | Establish seller responsibility, statutory refunds and consumer remedies. |
| **P1** | Beta consent continues recording the October notice version | Version and preserve the actual December notice. |

## 3. Privacy Notice

[Reviewed Privacy Notice](C:/Users/renja/.codex/worktrees/fix-batch-3-20261230/Anshkosh/app/(public)/privacy/page.tsx)

### A. Current privacy obligations are insufficiently addressed

**Lines 14–30, 104–108.**

The application handles passwords, which qualify as sensitive personal data under **SPDI Rule 3(i)**.

The applicable requirements include:

- Rule 4 — accessible privacy policy covering collection, purposes, disclosure and security practices.
- Rule 5(1)–(3) — consent, necessity, intended recipients and collecting/retaining agency names and addresses.
- Rule 5(4)–(7) — retention limits, purpose limitation, correction and withdrawal.
- Rule 5(9) — designated grievance officer and redress within one month.
- Rules 6–8 — disclosure, transfers and reasonable security practices.

The draft needs an accurate security-practices description and the actual agency address. Verify how the registration flow captures consent for applicable sensitive information.

**Sources:** [IT Act 2000, §43A](https://www.indiacode.nic.in/bitstream/123456789/13116/1/it_act_2000_updated.pdf), [SPDI Rules 2011, G.S.R. 313(E)](https://upload.indiacode.nic.in/showfile?actid=AC_CEN_45_76_00001_200021_1517807324077&filename=GSR313E_10511%281%29_0.pdf&type=rule).

### B. Browser-only storage statement is inaccurate

**Lines 45, 63–66, 81 and 84.**

The draft says planning drafts remain local and are never sent to Anshkosh.

The authenticated workspace explicitly saves and retrieves them from PostgreSQL.

- [ConnectedLaunchPage.tsx, line 34](C:/Users/renja/.codex/worktrees/fix-batch-3-20261230/Anshkosh/components/launch/ConnectedLaunchPage.tsx#L34)
- [ConnectedDrafts.tsx, line 30](C:/Users/renja/.codex/worktrees/fix-batch-3-20261230/Anshkosh/components/launch/ConnectedDrafts.tsx#L30)
- [founder-tool-drafts.actions.ts, line 16](C:/Users/renja/.codex/worktrees/fix-batch-3-20261230/Anshkosh/app/actions/founder-tool-drafts.actions.ts#L16)

**Required:** Disclose both storage modes, server-side retention, access, deletion and export coverage.

Legal basis: SPDI Rule 4 and, from May 2027, [DPDP Act §§4–5](https://www.indiacode.nic.in/bitstream/123456789/22037/1/a2023-22.pdf) and [DPDP Rule 3](https://upload.indiacode.nic.in/showfile?actid=AC_CEN_45_0_00003_2023-22_1763464807080&filename=dpdprules2025.pdf&type=rule).

### C. Retention and deletion

**Lines 14–22, 35, 84 and 89.**

| Claim | Verification |
|---|---|
| 90-day pending beta retention | Supported by code. Internal policy. |
| 180-day approved beta retention | Supported by code. Internal policy. |
| One-year closed consent retention | Supported by the cleanup code, subject to earlier deletion paths. |
| Newsletter retention of 180 days | Supported by cleanup code. |
| One-year statutory processing retention | Substantively supported by future DPDP Rules 6(1)(e) and 8(3), with specified purposes and conditions. |
| 48-hour advance erasure notice | Correct conditionally under future Rule 8(2). |

Rule 8's Third Schedule inactivity regime applies to specified large platforms, including e-commerce and social-media intermediaries with at least two crore registered Indian users, and online gaming intermediaries with at least fifty lakh. Anshkosh's qualification is **unverified**.

More immediately, where Anshkosh acts as an intermediary:

- **IT Rule 3(1)(g)** requires preservation of specified removed content and associated records for 180 days, potentially longer.
- **IT Rule 3(1)(h)** requires retention of registration information for 180 days following cancellation or withdrawal.

[account-privacy.ts](C:/Users/renja/.codex/worktrees/fix-batch-3-20261230/Anshkosh/lib/account-privacy.ts#L137) performs extensive hard deletion. I found no corresponding statutory preservation mechanism in the reviewed deletion paths.

**Required:** Reconcile active-account deletion with restricted statutory retention, subsequent erasure and processor deletion.

Sources: [IT Act §67C](https://www.indiacode.nic.in/bitstream/123456789/13116/1/it_act_2000_updated.pdf), [IT Rules 2021, consolidated 2026](https://www.meity.gov.in/static/uploads/2026/03/0b576f2071694b52e4cd6bb1b6dfab1e.pdf), [DPDP Rules 6 and 8](https://upload.indiacode.nic.in/showfile?actid=AC_CEN_45_0_00003_2023-22_1763464807080&filename=dpdprules2025.pdf&type=rule).

### D. Breach notification

**Line 89 — incomplete.**

Future DPDP Act §8(6) and Rule 7 require:

- Affected individuals to be informed without delay.
- Relevant protective steps and a contact person.
- Initial Board notification without delay.
- Detailed Board information within 72 hours, subject to an authorised extension.

There is also a **currently applicable** CERT-In regime for covered entities. Reportable incidents, including data breaches and data leaks, require notification within **six hours** of discovery or notification. Covered ICT logs must be retained securely for 180 days within Indian jurisdiction.

**Required:** Establish both incident-response procedures. The public notice need not reproduce the entire internal procedure.

Sources: [DPDP Rule 7](https://upload.indiacode.nic.in/showfile?actid=AC_CEN_45_0_00003_2023-22_1763464807080&filename=dpdprules2025.pdf&type=rule), [CERT-In Directions under IT Act §70B(6), clauses ii and iv, Annexure I](https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf).

### E. Rights, nomination and withdrawal

**Lines 85 and 124.**

- Access, correction and erasure broadly correspond to future §§11–12.
- The account JSON download alone does not establish full §11 compliance. Applicable recipient identities and sharing information must also be obtainable.
- Nomination under §14 is correctly described in principle, but statutory commencement is pending. No implemented nomination procedure was verified.
- The conditional Board complaint wording is appropriate. Section 13(3) requires exhausting the internal grievance opportunity first.
- Rule 14 requires published procedures and identification particulars. Its grievance framework has a 90-day maximum. The draft's 30-day target is a voluntary service commitment.
- Sections 5(3), 6(3) and Rule 3 require appropriate language access and independently understandable consent notices. The reviewed notices are English-only.

**Required:** Qualify pending statutory rights, publish actual procedures and prepare notices for existing consent records under §5(2).

Sources: [DPDP Act §§5–6, 11–14, 27](https://www.indiacode.nic.in/bitstream/123456789/22037/1/a2023-22.pdf), [Rules 3, 9 and 14](https://upload.indiacode.nic.in/showfile?actid=AC_CEN_45_0_00003_2023-22_1763464807080&filename=dpdprules2025.pdf&type=rule).

### F. Children, analytics and international transfers

The 18+ policy is legitimate. DPDP §2(f) establishes the under-18 definition. Future §9 and Rules 10–12 govern parental consent, harmful processing and restrictions on children's tracking.

The age declarations are present in the reviewed registration, comment, startup submission and beta flows. Their effectiveness for anonymous visitors, analytics and newsletter subscriptions remains **unverified**.

International transfers are not universally prohibited under DPDP §16 and Rule 15. Existing SPDI Rule 7 imposes separate requirements for qualifying sensitive data.

The analytics opt-in and withdrawal controls exist. However, the categorical claim that monitoring never sends names or identifiers exceeds what [faro.ts](C:/Users/renja/.codex/worktrees/fix-batch-3-20261230/Anshkosh/lib/faro.ts) establishes. Its redaction uses selected patterns. Actual transmitted payloads remain unverified.

---

## 4. Terms of Service and intermediary obligations

[Reviewed Terms](C:/Users/renja/.codex/worktrees/fix-batch-3-20261230/Anshkosh/app/(public)/terms/page.tsx) · [Grievance Officer component](C:/Users/renja/.codex/worktrees/fix-batch-3-20261230/Anshkosh/components/content/GrievanceOfficer.tsx)

Anshkosh's hosting of third-party profiles, comments and submissions makes intermediary treatment materially relevant under IT Act §2(1)(w). Final classification depends on its actual activities. Section 79 protection is conditional.

### A. Grievance deadlines

The writer's final correction to **24-hour acknowledgement and seven-day resolution is correct**.

The February 2026 amendments took effect on 20 February 2026.

| Obligation | Applicable deadline | Provision |
|---|---:|---|
| General acknowledgement | 24 hours | Rule 3(2)(a)(i) |
| General resolution | 7 days | Rule 3(2)(a)(i) |
| Specified removal requests | 36 hours | First proviso to Rule 3(2)(a)(i) |
| Specified intimate content and impersonation complaints | 2 hours | Rule 3(2)(b) |
| Qualifying court orders or authorised government intimations | 3 hours | Rule 3(1)(d) |
| Appeal following Grievance Officer communication | 30 days | Rule 3A(3) |

The 36-hour provision excludes Rule 3(1)(b)(i), (iv) and (xi). The two-hour obligation concerns reasonable and practicable removal or disabling measures for the specified complaints.

**Required:** Establish expedited reporting, appropriate monitoring and appeal instructions. Rule 3A also permits appeals for unresolved grievances. The generic contact target of two business days must not override statutory deadlines.

Sources: [Consolidated IT Rules](https://www.meity.gov.in/static/uploads/2026/03/0b576f2071694b52e4cd6bb1b6dfab1e.pdf), [G.S.R. 120(E), February 2026](https://www.meity.gov.in/static/uploads/2026/02/f55fe52418b03f58b0669f6a8bc03b6d.pdf), [MeitY amendment and corrigenda register](https://www.meity.gov.in/documents/gazettes-notifications/information-technology-intermediary-guidelines-and-digital-media-ethics-code-rules-2021-it-rules-2021-IjM5QjMtQWa).

### B. Prohibited content and periodic notices

**Terms lines 18–28.**

The prohibited-content list substantially addresses Rule 3(1)(b), but should expressly cover money laundering, applicable unlawful gaming promotions, deceptive message origins and other omitted categories.

More importantly:

- Rule 3(1)(c) requires specified compliance reminders **at least every three months**.
- Rule 3(1)(f) separately requires periodic policy communication at least annually.
- Rules 3(1)(ca), 3(1)(cb) and 3(3) introduce conditional synthetic-media obligations, including technical safeguards and labelling.

The change-announcement clause alone does not demonstrate compliance. Synthetic-media applicability to the actual upload and publishing features requires assessment.

Source: [IT Rules 2021 as amended, Rules 3 and 7](https://www.meity.gov.in/static/uploads/2026/03/0b576f2071694b52e4cd6bb1b6dfab1e.pdf).

### C. Paid services and refunds

**Terms lines 40–41.**

Referring customers to Payhip's terms is insufficient to establish Anshkosh's own obligations.

The Consumer Protection Act 2019 provides relevant protections under:

- §2(7) — consumer definition and commercial-purpose exclusion.
- §§2(28), 2(47) — misleading advertisements and unfair trade practices.
- §2(47)(viii) — deficient services and applicable refund requirements.
- §39 — refund, compensation and other remedies.

Depending on the commercial arrangement, E-Commerce Rules 4, 6 or 7 impose seller identification, pricing, grievance, refund and delivery obligations. Applicable consumer complaints generally require acknowledgement within 48 hours and redress within one month.

**Required:** Identify the contracting seller, applicable refund conditions, remedies for missed paid deadlines, total charges and complaint route. Preserve statutory consumer rights explicitly.

Founder purchases for commercial purposes may fall outside the statutory consumer definition. Coverage cannot be assumed universally.

**Unverified:** Payhip's actual product refund terms, merchant arrangement and checkout disclosures. The three linked product pages could not be retrieved during review.

Sources: [Consumer Protection Act 2019](https://www.indiacode.nic.in/bitstream/123456789/15256/5/A2019-35.pdf), [E-Commerce Rules 2020](https://consumeraffairs.gov.in/public/upload/files/E%20commerce%20rules_1732703966.pdf), [2021 amendment](https://consumeraffairs.gov.in/public/upload/files/Consumer%20Protection%20%28E-Commerce%29%20%28Amendment%29%20Rules%2C%202021_1732704241.pdf).

### D. Liability, jurisdiction and ownership

| Provision | Conclusion |
|---|---|
| ₹2,500 or preceding 12 months' fees liability cap | Contractual choice. No statutory basis for this amount. Enforceability **unverified**. Consumer Protection Act §§2(46), 49(2), 59(2) permit scrutiny of unfair conditions. |
| Hyderabad jurisdiction | The existing qualification is helpful. Expressly preserve competent consumer forums under §§34(2)(d), 47(4)(d). |
| 18+ eligibility | Supported as a contractual policy by Contract Act §11 and Majority Act §3. |
| Content ownership and licence | Clarify ownership subject to third-party rights, licence duration, territory, consideration and termination. Copyright Act §§17, 19, 30 and 30A apply. |
| Electronic acceptance | IT Act §10A recognises electronic contracting. The Google registration path's actual Terms acceptance remains unverified. |

Sources: [Consumer Protection Act](https://www.indiacode.nic.in/bitstream/123456789/15256/5/A2019-35.pdf), [Contract Act 1872](https://www.indiacode.nic.in/bitstream/123456789/2187/2/A187209.pdf), [Majority Act 1875](https://www.indiacode.nic.in/bitstream/123456789/15299/1/majorityact.pdf), [Copyright Act 1957](https://www.indiacode.nic.in/bitstream/123456789/1367/5/a1957-14.pdf), [Code of Civil Procedure §20](https://www.indiacode.nic.in/bitstream/123456789/2191/1/eng.pdf).

## 5. Beta Tester Consent

[Reviewed Beta Tester Consent](C:/Users/renja/.codex/worktrees/fix-batch-3-20261230/Anshkosh/app/(public)/beta-consent/page.tsx)

**The strongest of the three drafts, subject to three material corrections.**

1. **Withdrawal — line 39.** Consent is given through a checkbox. Withdrawal requires email and potentially contacting two parties. Comparable ease has not been demonstrated. Future DPDP §§6(4)–(6), 8(7) and Rule 3(c) require effective withdrawal and cessation arrangements. Provide an authenticated withdrawal link or equivalent mechanism.

2. **Consent evidence.** [beta-tester.schema.ts, line 3](C:/Users/renja/.codex/worktrees/fix-batch-3-20261230/Anshkosh/lib/validators/beta-tester.schema.ts#L3) still records `beta-tester-v1-2026-10`. Preserve the December text under a new version and retain historical versions. Future §6(10) places the evidentiary burden on the fiduciary.

3. **Founder responsibilities.** Establish whether founders independently determine processing purposes or act on Anshkosh's behalf. The statement concerning external copies is reasonable, but cannot waive applicable processor obligations. See §§2(i), 2(k), 8(1)–(3) and 8(7).

The following implementation claims are supported by the reviewed code:

- Separate affirmative consent and adult confirmation.
- Founder receives the applicant's email only after approval.
- Declined identifying information is cleared.
- Expired requests are filtered from the dashboard.
- Hourly retention work is scheduled.

Production execution and external founder compliance remain unverified.

Sources: [DPDP Act](https://www.indiacode.nic.in/bitstream/123456789/22037/1/a2023-22.pdf), [DPDP Rules](https://upload.indiacode.nic.in/showfile?actid=AC_CEN_45_0_00003_2023-22_1763464807080&filename=dpdprules2025.pdf&type=rule).

## 6. Complete placeholder inventory

**16 visible occurrences remain.**

| Information required | Occurrences |
|---|---:|
| Legal operator name across Privacy, Terms, Beta Consent and Trust & Safety | 4 |
| Contact-form retention | 1 |
| Grafana retention | 1 |
| Calendly retention | 1 |
| Hosting/database country | 1 |
| Cloudflare R2 location | 1 |
| Brevo, Google, Cloudflare, Calendly and Payhip processing countries | 5 |
| Grafana region | 2 |

Also verify the business address, Grievance Officer appointment, actual vendor arrangements, security controls and backup retention.

The legislation does not universally require publishing every vendor country. These placeholders are factual commitments introduced by the draft and must be resolved accurately or replaced with truthful, appropriately scoped disclosures.

---

**Final recommendation:** Hold publication pending the P0 corrections. The statutory references are broadly directionally sound, and the amended seven-day grievance deadline is correct. The principal risks are inaccurate operational promises, unresolved operator details, current intermediary obligations and incomplete withdrawal arrangements.

This is an independent primary-source and implementation review. Formal enforceability, operator classification and contractual arrangements remain subject to qualified Indian counsel and factual confirmation.
