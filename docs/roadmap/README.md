# Elcomware NGO Platform delivery roadmap

The product goal is to let an NGO run its public website and progressively adopt the operational workflows it needs. Each organisation gets its own deployment, database, media store and secrets. Common Ground is the fictional organisation used to inspect the Phase 0 website and CMS. See the [implementation status](../STATUS.md) for verified work and [architecture](../architecture/overview.md) for the platform boundaries.

## How we run the backlog

The estimates assume two-week sprints, two developers with roughly 15 combined engineering days after support and review, access to a client content owner, and time from a designer or QA reviewer. Plan around one complete workflow and two or three supporting stories per sprint. Use the first two Sprint Reviews to recalibrate based on finished stories. The proposed 16-sprint sequence is a planning estimate. Provider onboarding, content readiness, data access and outcomes from the pilot can change the order and scope.

| Scrum activity | Working agreement |
| --- | --- |
| Product backlog | The Product Owner orders stories against the next release goal. The story ID, user, acceptance checks, integration prerequisites and retained data go in the issue. The client names an acceptance owner for each workflow. |
| Sprint Planning | The Developers choose a single Sprint Goal, negotiate the stories that fit, and write an integration and verification plan for the increment. Select stories whose external dependencies are available or whose pilot works independently. |
| Daily Scrum | Developers inspect progress toward the goal, adapt the Sprint Backlog, and surface blockers affecting the complete user flow. |
| Sprint Review | Demonstrate the actual increment to the client in a staging or pilot deployment. Use synthetic or authorised test data. Record what the client could complete, evidence and follow-up backlog changes. |
| Retrospective | Choose one measurable change in how the team works and check it in the next sprint. The Scrum Master helps the team address impediments and protects the review cadence. |

An increment meets the Definition of Done when its demonstrated workflow works end to end, migration and recovery effects are recorded, allowed and denied roles are exercised at server boundaries, and relevant tests and a production build pass. Public interactions get a phone-width and keyboard check. Sensitive changes include data inventory, retention, audit and export checks applicable to their workflow. Update the operator or editor guide, include a release note and record test evidence by revision. A partially working feature stays outside the client increment. Broad release also requires the phase-specific gate below.

| Phase | Planned sprint range | Release outcome |
| --- | --- | --- |
| 0. Website and CMS foundation | 0.1–0.2 | Reusable demonstration, protected editorial workflow and deployment/recovery baseline |
| 0.3 Existing-system interoperability | 0.3 | Optional CiviCRM read-only connector, provider contract and protected dashboard; no donor import or writeback |
| 0.4 Premium administration | 0.4 | Role-aware Elcomware admin shell, branded login, live dashboard, shared design tokens and Windows development fixes |
| 0.5 Workspace consistency and access clarity | 0.5 | Unified staff typography, restrained component tokens, a task-first dashboard, honest role copy and a voluntary session check |
| 1. Client website launch | 1.1–1.2 | Branded content reviewed in staging, then a public client site with measured handoff |
| 2. Community engagement | 2.1–2.2 | Enquiry ownership, event registration and consent-aware communications |
| 3. Donors and fundraising | 3.1–3.2 | One hosted giving provider, reconciliation, donor history and campaign reporting |
| 4. Volunteers and partners | 4.1–4.2 | Intake, assignment, hours and a private partnership register |
| 5. Grants | 5.1–5.2 | Grant deadlines, restricted documents, deliverables and exportable evidence |
| 6. Workforce and governance | 6.1–6.2 | Staff directory and controlled onboarding, board decisions and follow-up |
| 7. Reporting and hardening | 7.1–7.2 | Documented metrics and exports, a proven recovery exercise and an operator handoff |

## Phase 0 — Website and CMS foundation

**Sprint 0.1 — Browse and update a fictional NGO site.** The client can visit Common Ground, browse approved content and submit an enquiry. An authorised editor can maintain published information through the CMS.

| Story | Acceptance for the Sprint Review |
| --- | --- |
| P0-01. As a visitor I can find the mission, work, news, resources, events and contact options. | Home, about and the configured collection pages render at desktop and phone widths. A published detail page and resource download resolve. Demo claims and generated imagery are labelled as fictional. Disabled collection routes return 404. |
| P0-02. As an editor I can place content blocks, save a draft and preview it. | Create a page using the block library, provide image alt text, save and preview the new content from an authorised session. Anonymous REST and page reads cannot retrieve the draft. |
| P0-03. As a visitor I can send a contact enquiry and understand the outcome. | A consented sample reaches the private inbox once. Invalid input is rejected, the honeypot is handled, and anonymous access to enquiry records is refused. |

**Sprint 0.2 — Reuse the site for a second identity and operate it.** The client can change the visual presentation and publishing duties from admin. An operator can reproduce the same reviewed release from an empty database.

| Story | Acceptance for the Sprint Review |
| --- | --- |
| P0-04. As a content owner I can change branding and navigation immediately. | Change the organisation name, preset, font preset, density, corners, width, header and light or dark mode in the CMS. Refresh the site and observe the changes without rebuilding. An unsafe token or destination is rejected before it can reach the renderer. |
| P0-05. As an owner I can delegate editing and publishing safely. | A correctly scoped editor can save a draft. A publisher can publish it. Anonymous users then see the new revision. Role assignment, final owner protection and audit metadata are verified with allowed and denied actions. |
| P0-06. As an operator I can create and recover an isolated installation. | Apply migrations to an empty PostgreSQL database, bootstrap the owner with supplied credentials, run the explicit demo seed twice, build and start the app, and verify health and persistent media. Recover a copy from database and media backups and sign in. |

**Dependencies and risk.** Requires pinned Node, Payload, Next.js and PostgreSQL, the initial schema and fictional seed. The highest release risks are draft leaks, privilege escalation and accidental reliance on sample credentials. Cover anonymous, editor, publisher and owner paths with test fixtures and keep bootstrap explicit.

**Release gate.** The route, CMS, publishing, permissions, theme, form, migration and production-build checks have recorded results. A demonstrated empty install reaches health after migrations, and the seed retains the expected record count after a second run. The repository includes operator runbooks, container and object-storage configuration and verifiable asset provenance. Record separately where container or hosted checks require an environment that is still pending.

**Excluded scope.** Client hosting and domain launch, email delivery, in-platform payments, registration, donor CRM, case management and staff workflows sit in later increments.

## Phase 0.3 — Reuse mature nonprofit software (integration foundation)

**Sprint goal:** A platform owner can enable a separately hosted CiviCRM sandbox and let a narrowly authorised staff role inspect a small page of existing contacts, contributions, memberships or events without importing records, editing the CRM, or weakening the public website. The staff dashboard displays the integration status without exposing credentials. This is an optional foundation increment, not a donor CRM release.

| Story | Acceptance for the Sprint Review |
| --- | --- |
| P0-07. As an operator I can choose to connect an existing CRM. | Default is disabled. Configure only an approved HTTPS APIv4 endpoint and a server-side AuthX key. Missing or invalid settings produce a safe state and do not stop public publishing. |
| P0-08. As an owner I can delegate integration inspection and constituent reading separately. | Owner-only defaults, new database grant options, allowed and denied access through the protected API, and no transfer of credentials, raw unknown fields or external error bodies. |
| P0-09. As an authorised fundraising staff member I can inspect existing constituent records. | Four fixed read-only record categories, bounded pagination, error handling, no database replication and a usable dashboard section. Test with a mocked API; a live CRM sandbox remains a client-specific integration gate. |
| P0-10. As an operator I can open a fresh browser-based review installation. | Codespaces configuration provisions an isolated PostgreSQL demo, generates private credentials, starts the website, and exposes a GitHub-authenticated private forwarded port. No permanent production deployment is implied. |

**Dependencies and risk.** The existing Phase 0 permissions and migration system, an optional CiviCRM APIv4 sandbox, and independent deployment secrets. Protect CRM data as restricted material. Keep donor transaction writing, payment callbacks, consent changes and scheduled syncing in their later releases.

**Release gate.** Pinned stable Payload packages, passed unit and integration/build CI, role enum migration, private preview instructions, credential and upstream-error redaction, and recorded evidence of an authorised CiviCRM sandbox before a real client connection.

For parity decisions, see [Drupal/CiviCRM capability map](../integrations/drupal-parity.md).

## Phase 0.4 — Premium administration experience

**Sprint goal:** A staff member can sign in through a branded Payload login, use a responsive and permission-filtered workspace sidebar, read real overview counters and recently changed pages, and rebrand the staff experience through the existing validated organisation settings. The underlying Payload collections, authentication and publishing workflows remain operational.

| Story | Acceptance for sprint review |
| --- | --- |
| P0-11. Premium administrative shell | Authenticated sidebar with real supported links, account/logout, public-site switch, keyboard focus and phone-width navigation. No unfinished CRM/HR capabilities shown as live. |
| P0-12. Useful overview | Real published-page, draft, programme, event and enquiry counts subject to current grants. Quick actions open real CMS routes. Client can create and edit a page from the workspace. |
| P0-13. Rebrand without rebuilding | Change a validated brand preset, colours, font, density, shape and organisation identity through the CMS and verify both public website and staff admin update. Optional uploaded organisation logo replaces the default mark. |
| P0-14. Windows stability and regression protection | Fix the local development HMR origin, provide a bounded-memory Webpack option, supply browser favicon, and record analysis of memory, package import and session-preference logs without weakening authentication. Verify TypeScript, unit tests, database migrations and production build. |

**Compatibility rule:** The redesign uses Payload's documented extension points rather than patching Payload internals. One narrow dependency on the exported but internal-tagged useNav hook is isolated behind the WorkspaceNavigationClient component and must be revalidated for major upgrades. See [admin architecture and rollback plan](../architecture/admin-workspace.md).

**Not yet included:** Full custom per-collection editors, multi-instance reporting, a tenant-management page, or client-ready donor/grant/HR modules. Live screenshot review and cross-browser accessibility remain client acceptance gates.

## Phase 0.5 — Workspace consistency and access clarity

**Sprint goal:** Make the staff interface more useful and visually coherent without changing Payload's public theme choices, authorisation rules, database schema or editing engine. All staff pages share one sans-serif UI family and related corner tokens; the dashboard becomes task-focused rather than marketing-led.

| Story | Acceptance for sprint review |
| --- | --- |
| P0-15. Disciplined UI design | Website and administration retain rebrandable primary/accent colours, but staff surfaces use a consistent sans-serif family, restrained neutral backgrounds, a compact headline and limited control/surface radius values. No hardcoded organisation identity is introduced. |
| P0-16. Access clarity | An owner sees full owner status and the self-owner protection rule; an editor is told to prepare drafts, not to publish. A staff member can voluntarily check whether their Payload sign-in is currently active, without exposing a token or granting extra privileges. |
| P0-17. Preserve safety and testability | Database-stored grants and role checks remain unchanged. Verify owner status and rights against a read-only local database check, typecheck, tests, migration/integration CI and production build. |

**Remaining investigation:** A specific operation returning 401 or 403 requires its exact route, action, account role and response timestamp to distinguish session expiry from an intentional role restriction or application defect. Do not claim the entire permissions problem is fixed until it is reproduced and retested. Later client reviews should include editing forms, media library filtering, approval workflows and keyboard access in the CMS.

## Phase 1 — Client website launch

**Sprint 1.1 — Review the first client's site.** A content owner can open a restricted staging site, review branded pages and approve changes through the real publishing workflow.

| Story | Acceptance for the Sprint Review |
| --- | --- |
| P1-01. As a communications lead I can apply our identity and publish our web content. | Import or enter an agreed inventory of client pages, photos, navigation and resource links. Record image rights and alt text. Confirm client pages and metadata contain no Common Ground examples. |
| P1-02. As a reviewer I can review and publish without giving editors owner rights. | One editor and one publisher practice drafting, previewing, publishing and correcting the homepage. Record role assignments and the client-approved content inventory. |

**Sprint 1.2 — Put approved content on the client domain.** An external visitor can use the site on the agreed domain, and on-call staff can recover and maintain it using the handoff.

| Story | Acceptance for the Sprint Review |
| --- | --- |
| P1-03. As a returning visitor I can reach the new pages through known links. | Map the agreed legacy URLs to valid destinations, check HTTPS and canonical links on the live origin, and verify required routes, forms and downloadable resources. |
| P1-04. As the client operator I can verify and maintain the deployed site. | Receive health alert evidence, complete a test restore in a separate environment and contact the named application and hosting owners. Document content freeze and rollback during the launch window. |

**Dependencies and risk.** Phase 0, client identity and content approval, domain and TLS access, and a configured production database, media and recovery destination. Collect the legacy URL inventory early and verify redirects in staging. If the domain is delayed, Sprint 1.1 remains a usable review environment.

**Release gate.** All agreed core routes and mapped priority redirects pass from the public origin. A keyboard and phone-width walkthrough covers initial navigation, content and contact. The client approves the content inventory and privacy text, two staff demonstrate the publishing workflow, and the operator records the recovery rehearsal, launch time and rollback point.

**Excluded scope.** A hosting purchase, domain change and outbound communications require their own client authority. Website launch includes a configured external giving link when supplied, with campaign and transaction handling reserved for Phase 3.

## Phase 2 — Community engagement

**Sprint 2.1 — Resolve public enquiries.** A client inbox team can work a private queue through to a recorded outcome.

| Story | Acceptance for the Sprint Review |
| --- | --- |
| P2-01. As an inbox coordinator I can assign and track an enquiry. | Submit from the website, assign to a named staff member, filter by unassigned/open/resolved and record a resolution or duplicate link. An unrelated role cannot read the thread through the API or admin. |
| P2-02. As a data steward I can apply the enquiry retention policy. | The queue shows due records under the approved retention rule. An authorised user can carry out retention and see an audit event that excludes private message content. |

**Sprint 2.2 — Register for a community event.** A visitor can register and withdraw, and programme staff can manage capacity and agreed communications.

| Story | Acceptance for the Sprint Review |
| --- | --- |
| P2-03. As a visitor I can register or cancel with clear capacity feedback. | A capacity-three event accepts only three active registrations under concurrent requests. A retry does not double-book. Cancellation frees a place and staff see the current attendee count. |
| P2-04. As a communications lead I can send approved opt-in records to our provider. | Separate event communications from newsletter consent. Record source, time and wording revision. Confirm opt-in, retryable delivery and opt-out suppression for one configured provider. |

**Dependencies and risk.** Phase 1 public forms, named inbox owner, client retention and consent decisions, provider access for P2-04. Keep registration operational with an on-screen confirmation while provider credentials are pending. Pilot events use a known capacity and a simple cancellation policy.

**Release gate.** Three of three test enquiries reach an assigned and resolved state. Registration tests cover capacity, concurrency, cancellation and duplicate prevention. Consent and unsubscribe cases pass against the provider test account. Enquiry and attendance access and retention are demonstrated to the client owner.

**Excluded scope.** Paid ticketing, mass-message campaign design, beneficiary case notes and safeguarding records.

## Phase 3 — Donors and fundraising

**Sprint 3.1 — Accept and reconcile a hosted donation.** A visitor gives through one provider. A fundraiser can reconcile the result to the intended campaign and route discrepancies to review.

| Story | Acceptance for the Sprint Review |
| --- | --- |
| P3-01. As a donor I can give from a campaign page and receive the provider’s result. | The campaign hands over its identifier to hosted checkout. Success, cancellation and failure have clear end states. Signed events associate the donation with the campaign. Replayed events do not duplicate gifts. |
| P3-02. As a finance reviewer I can reconcile received, pending and refunded gifts. | Compare the donor ledger to a synthetic provider settlement export covering success, refund and an unmatched item. Display the variance and make the unmatched record reviewable by a restricted role. |

**Sprint 3.2 — Maintain donor relationships and campaign progress.** Fundraising staff can inspect an authorised donor history and reconcile campaign totals for an agreed period.

| Story | Acceptance for the Sprint Review |
| --- | --- |
| P3-03. As a fundraiser I can see donation history and communication preferences. | Use a private donor view with known gifts and opt-in state. A permitted user can resolve a duplicate without losing the transaction references. Website-editor and anonymous access are refused. |
| P3-04. As a campaign owner I can review progress and export the supporting records. | Net amounts reconcile to the approved ledger for the same dates and currency. The export applies scope and permissions, neutralises spreadsheet formulas in text, and records an export event. |

**Dependencies and risk.** A launched fundraising page, verified provider sandbox and settlement data, agreed currencies, refunds, consent and ownership. Hosted checkout puts card entry at the provider. Test late, repeated and out-of-order provider events before accepting live traffic.

**Release gate.** One approved provider passes success, failure, cancellation, refund and replay tests. A finance reviewer reconciles the agreed test batch with no unexplained variance. A data steward verifies permission, retention and consent behaviour before any live donor import.

**Excluded scope.** Card custody, tax-compliance decisions, full accounting, multi-provider orchestration and unreviewed legacy merges.

## Phase 4 — Volunteers and partners

**Sprint 4.1 — Move a volunteer from interest to assignment.** A volunteer coordinator can process the existing interest form and fill a real programme shift with the appropriate people.

| Story | Acceptance for the Sprint Review |
| --- | --- |
| P4-01. As a volunteer coordinator I can review, accept, decline or request more information. | A submitted interest appears in a restricted queue. An assigned reviewer records status and next action. An applicant sees the acknowledgement and their own status link, cannot access another application and can withdraw. |
| P4-02. As a programme lead I can assign a suitable volunteer to a capacity-limited shift. | The first eligible assignment consumes capacity. Conflicting or excess assignments are blocked or surfaced for explicit override by the authorised coordinator. Cancellation returns capacity. |

**Sprint 4.2 — Track participation and partnership actions.** Programme leads can approve hours and see the next action on an active partnership.

| Story | Acceptance for the Sprint Review |
| --- | --- |
| P4-03. As a coordinator I can capture and approve volunteer attendance and hours. | Check in two volunteers, correct one mistaken entry with an audit trail and export approved hours for the selected programme and period. |
| P4-04. As a partnerships lead I can maintain a restricted partner contact and milestone register. | Assign a private contact and next action with due date and owner. A separately approved public partner profile shows approved details only. Public readers cannot retrieve internal partnership notes. |

**Dependencies and risk.** Phase 2 enquiry intake, programme ownership, consent, minimal profile fields and a client safeguarding contact. Keep the pilot to adult general volunteering roles and a small set of approved partners. Handle suitability through an agreed staff decision rather than collecting sensitive evidence in the website CMS.

**Release gate.** Three synthetic applications reach distinct outcomes. A shift capacity test and a cancellation test pass. One hours export reconciles to reviewed assignments and a public partner listing remains separate from the private record.

**Excluded scope.** Background-check document storage, child profiles, location tracking, complex scheduling and contractual procurement.

## Phase 5 — Grants

**Sprint 5.1 — Keep grant work and deadlines visible.** A grants lead can track an opportunity through submission and assemble the grant team around upcoming deadlines.

| Story | Acceptance for the Sprint Review |
| --- | --- |
| P5-01. As a grants lead I can record opportunities, applications, owners and status. | Create a pipeline with opportunity, preparing, submitted, awarded and closed states. Record deadlines in the client time zone and show due and overdue work grouped by owner. |
| P5-02. As a reviewer I can use private supporting documents. | Upload an approved test attachment to dedicated private storage. Authorised reviewers can download it through an expiring or authenticated route. A signed-out session and a website editor cannot retrieve it. |

**Sprint 5.2 — Deliver progress evidence against an award.** Award owners can track specific deliverables and give a grant reviewer an export with supporting evidence references.

| Story | Acceptance for the Sprint Review |
| --- | --- |
| P5-03. As an award owner I can assign deliverables and update their progress. | Record owner, due date, status and evidence for two milestones. Show an overdue alert for a missed milestone and record correction history. |
| P5-04. As a grants reviewer I can export evidence for a reporting period. | The export includes only that grant's approved milestones and evidence references, records who exported it and is readable by the selected recipient. A second grant’s data remains outside the export. |

**Dependencies and risk.** Programme identifiers, approved grant fields and a restricted storage design with recovery and retention demonstrated by an operator. Confirm what belongs in the grant system with the client before document import. Use manual references to financial records where no integration has been commissioned.

**Release gate.** A synthetic opportunity reaches a submitted application and an award with two deliverables. Overdue tracking, document authorisation and restore, and a period export pass review with the grants owner.

**Excluded scope.** Automatic submission to funders, regulated accounting, certification of compliance and beneficiary records.

## Phase 6 — Workforce and governance

**Sprint 6.1 — Onboard staff and revoke access on exit.** An operations lead can keep a private staff directory and follow a repeatable access checklist.

| Story | Acceptance for the Sprint Review |
| --- | --- |
| P6-01. As an operations lead I can track staff assignments and onboarding tasks. | With restricted access, record work identity, team and manager and assign account and training tasks to named owners. Public staff profiles remain independently published content. |
| P6-02. As an owner I can disable a departing member's access with a record of the action. | Completing the access step revokes grants or disables the account through the approved workflow. The next protected request fails, task history is kept, and the last owner remains protected. |

**Sprint 6.2 — Follow through on governance decisions.** A board secretary can keep meeting records and assign actions inside a defined board scope.

| Story | Acceptance for the Sprint Review |
| --- | --- |
| P6-03. As a board secretary I can publish meeting material to authorised members. | Create an agenda, link private attachments, record attendance and publish minutes with revision history. A staff account outside the board scope cannot retrieve drafts, minutes or attached files. |
| P6-04. As a board chair I can review decisions and outstanding actions. | Link a decision to its meeting, assign named owners and due dates, and list outstanding actions visible to the correct members. A later correction preserves prior decision history. |

**Dependencies and risk.** Named HR and board roles, offboarding owner, approved data fields, private storage and records retention. Separate board and work-identity access from ordinary website publishing and test cross-role denial. Limit the pilot to work identity information and agreed governance records.

**Release gate.** Run one synthetic joiner-to-leaver workflow including a denied session after removal. Review one meeting and decision from agenda through follow-up. Validate archive/recovery and access separately for HR, board, website and anonymous roles.

**Excluded scope.** Payroll, benefits, identity-document vaults, medical records, formal e-signatures and statutory filings.

## Phase 7 — Reporting and hardening

**Sprint 7.1 — Use reproducible programme and operations reports.** A manager can answer defined questions from the released modules and reuse the same filters in permitted exports.

| Story | Acceptance for the Sprint Review |
| --- | --- |
| P7-01. As a programme manager I can review defined measures over a known period. | Show agreed measures for event attendance, gifts and approved volunteer hours from released modules. Display metric definition, reporting time zone and data refresh time. The displayed test totals reconcile to the underlying filtered records. |
| P7-02. As a reporting lead I can produce a permission-scoped export. | Export test aggregates for two reporting periods with source IDs available to authorised reviewers. Withhold restricted records and small-group detail according to the agreed rules. Record the actor, scope and export time. |

**Sprint 7.2 — Prove the service can be operated and recovered.** The client can see what is monitored, who responds and how quickly the observed system can recover.

| Story | Acceptance for the Sprint Review |
| --- | --- |
| P7-03. As an on-call operator I can detect service and backup problems. | Exercise an alert for a failed health check and a missed backup. Route each to its named owner and link the relevant runbook. Verify logs exclude secrets and submitted form content. |
| P7-04. As the client owner I can observe recovery and approve operational readiness. | Restore the database plus public and private media to an isolated staging deployment. Run the priority workflows. Record actual recovery time, data loss window, unresolved findings and accountable owners. |

**Dependencies and risk.** Implemented source modules, client-approved metrics and access, and a representative load profile. Reporting depends on stable metric definitions and recoverable source records. Reserve time for operational fixes throughout earlier phases and use this increment to test the combined system.

**Release gate.** Reconcile the agreed reporting dataset and role-filtered export. Demonstrate service and backup alerts. Meet the client’s agreed recovery point, recovery time and load targets in measured exercises. Close material findings affecting confidentiality, data integrity and priority workflow availability before broad release.

**Excluded scope.** Cross-client data pooling, predictive scoring, external accreditation and unsupported uptime guarantees.
