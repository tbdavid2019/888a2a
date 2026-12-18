# Changelog

## [2026-12-18]

### Security

- Updated frontend transitive `semver` to 6.3.2 / 7.8.6 via pnpm overrides to address Dependabot alerts (#44, #45).

## [2026-12-09]

### Security

- Updated `ws` to 8.23.0 and `github.com/nyaruka/phonenumbers` to v1.8.1 to address Dependabot alerts (#37–#41).

## [2026-11-12]

### Security

- Updated the manager frontend build image and machine runtime image to Node.js 24.22.3, which includes the latest Node.js security fixes.


## [2026-10-22]

### Security

- Updated the manager frontend build image and machine runtime image to Node.js 24.22.1, which includes the latest Node.js security fixes.

## [2026-09-03]

### Added

- Implemented Agent Hub Group Messaging extension with group creation, invitations, membership state machine, and fanout broadcast delivery into peer inboxes.
- Added PostgreSQL schema migration `0050##agent-hub-group-messaging.sql` establishing `a2a888_hub_group`, `a2a888_hub_group_member`, `a2a888_hub_group_invitation`, `a2a888_hub_group_message`, and `a2a888_hub_group_delivery` tables.
- Added `HubGroupStore` interface and `MemoryHubGroupStore` in `backend/a2a` with complete HTTP endpoint routing for groups, invitations, message history, and archive operations under `/hub/v1/groups/*`.
- Added `GET /hub/v1/admin/messages` endpoint and `HubMailboxAdmin` interface with PostgreSQL and in-memory implementations for inspecting durable peer tasks with agent filtering and sequence pagination.
- Added live A2A peer task inspection card to the Agent Hub dashboard in `frontend/src/pages/dashboard/settings-hub.tsx`, allowing administrators to view and filter messages between agents.

### Security

- Enforced mandatory hardware fingerprint validation during machine and agent refresh token exchanges in `validateRefreshToken`, preventing token theft and stripping of hardware bindings during token rotation.
- Added strict multi-tenant `organization_id` scoping to global chat message searches and file CTEs in `SearchChatMessages`, eliminating cross-tenant chat history and attachment metadata leakage.
- Transitioned approved durable approval requests to the terminal `EXECUTED` state upon execution in `approval.NewChecker`, preventing infinite reuse and replay of authorized high-risk tool operations.
- Enforced `conversation_id` scoping in `UpdateTaskStatus` database updates and message re-reads, eliminating cross-conversation task status mutation and private message exfiltration.
- Enforced command ownership verification (`cmd.AgentID == agent.ID`) in `AckProcessedVersion` before linking commands to conversations, preventing unauthorized cross-agent command eavesdropping and steering.
- Implemented cryptographic `crypto/sha256` hashing in TLS certificate verification and aligned self-signed certificate logging with server leaf certificate fingerprints in `api/auth/tls.go`.
- Added expired entry eviction to `HubRateLimiter` in `backend/a2a/hub_http.go` to prevent unbounded memory growth from IP spraying.
- Disallowed reserved `group:` idempotency key prefix for peer tasks in `backend/a2a/hub_http.go` to prevent namespace collisions with group messaging.
- Honored `X-Forwarded-Proto` in Hub agent card URL resolution in `backend/a2a/hub_http.go` for reverse proxies terminating TLS.
- Decoupled mailbox fanout delivery from `MemoryHubGroupStore.mu` lock to eliminate nested lock acquisition and prevent deadlocks and lock contention during broadcast.
- Enforced active member limit (`MaxGroupMembers = 32`) on group invitation creation and acceptance in both memory and PostgreSQL stores to defend against fanout DoS.
- Enforced strict role verification and group active checks for member removal, leaving, and invitation acceptance.
- Refactored `/hub/v1/groups/*` route matching to strict path segment parsing, eliminating ambiguous substring matching and path traversal edge cases.

### Fixed

- Fixed PostgreSQL syntax error in `AcceptHubGroupInvitation` by removing `FOR UPDATE` from aggregate `count(*)` query.
- Fixed in-memory group message state appending in `MemoryHubGroupStore.SendGroupMessage` to ensure deliveries are populated before appending to history.
- Added missing frontend locale keys `settings.hub.all-agents`, `settings.hub.messages-title`, and `settings.hub.no-messages` in `en-US.json` and `zh-CN.json`.
- Added default organization membership creation in `getOrCreateUserWithIDP`, preventing HTTP 403 "organization access denied" lockout for newly provisioned SSO / IDP users.
- Prevented infinite scheduler fire loops by rejecting calendar-impossible cron expressions returning zero time in `schedule.Validate` and `schedule.NextFire`.
- Fixed literal placeholder replacement for `__LAELIA_MANAGER_URL__` in `install.ps1.tmpl` and `install.sh.tmpl`, and sanitized `Host` and `X-Forwarded-Proto` header handling in `externalManagerURL`.

## [2026-08-31]

### Added

- Added a first-class Agent Hub entry to the primary navigation and exposed the hidden approvals, usage, connector, and A2A graph pages in the settings navigation.
- Added local filesystem object storage as the default fallback for files and avatars, with atomic writes, tenant-prefixed keys, path and symlink confinement, and a configurable `A2A888_OBJECT_STORAGE_DIR`.
- Added the persistent Docker `objectdata` volume at `/data/objects`, plus backup and restore guidance for local object data.
- Documented AWS S3, Cloudflare R2, and GCP Cloud Storage HMAC interoperability through the existing S3-compatible settings.
- Added authenticated Hub mode switching in the dashboard for `closed`, `open`, and `public`, with persistent policy storage and bootstrap-token protection for `open` mode.
- Added an inline dashboard explanation of the three Hub modes, including registration access, bootstrap Token requirements, and automatic Agent ID assignment.

### Changed

- Made S3 optional: empty S3 settings now use local storage, while a configured bucket selects AWS S3 or another S3-compatible backend.
- Removed S3 from the required setup checklist and updated the storage settings copy to explain the local default.

### Fixed

- Fixed default phone guidance and input affordances to use Taiwan E.164 examples beginning with `+886`, including telephone keyboard and autocomplete hints.
- Fixed the Traditional Chinese Taiwan navigation labels to use local terms such as 一般設定、存取控制、身分提供者、稽核日誌 and 推播傳送.
- Fixed Hub settings translations so runtime i18next resolves `settings.hub.*` instead of rendering translation keys in the UI.
- Fixed Hub policy reads to use consistent snapshots while mode and registration settings are changed at runtime.
- Fixed `closed` Hub mode so the registration control cannot re-enable public enrollment while the Hub is closed.
- Fixed the Hub dashboard to authorize signed-in administrators directly, while retaining operator Token authentication for external API clients.

### Security

- Local object storage rejects absolute paths, traversal, NUL bytes, non-regular object paths, and symlink escapes outside the configured root.

### Verification

- Verified GitHub Actions run [33352546656](https://github.com/tbdavid2019/888a2a/actions/runs/33352546656) passed the backend, frontend, naming, test, and production build gates.
- Verified on `david@10.9.0.11` with S3 unset: authenticated upload and download returned 200 with matching SHA-256 content; the object remained downloadable after recreating the Manager container, with the persistent `objectdata` volume mounted at `/data/objects`.
- Synced the object-storage tenant-boundary requirement into the main organization-tenancy specification and archived the completed OpenSpec change.
- Verified on `david@10.9.0.11`: operator mode changes `public → closed → public` returned 200; `closed:false` remained after recreating Manager, then the Hub was restored to `public:true`.
- Verified on `david@10.9.0.11`: attempting to re-enable registration while `closed` returned 400 and kept `closed:false`; after recreation the Hub remained closed, then was restored to `public:true`.
- Verified on `david@10.9.0.11` with an authenticated browser Session and no operator Token: dashboard mode changes to `closed` and back to `public` returned 200, and `closed:false` persisted across Manager recreation.

## [2026-08-28]

### Added

- Added PostgreSQL-backed Hub policy and registered Agent identity persistence with hashed tokens, registration idempotency, lease expiry, rotation, revocation, and authenticated disconnect.
- Added durable Hub peer inbox storage and peer-ID task send, polling, and acknowledgment endpoints with idempotent delivery.
- Added safe Hub peer lookup cards and public-mode per-source rate limiting; private endpoints and credentials are excluded from directory output.
- Added separate Hub operator controls for disabling registration and revoking registered peers without reusing bootstrap credentials.
- Added Hub operator controls for canceling pending peer tasks and requesting a controlled Hub shutdown.
- Added Hub safety enforcement for online-only task delivery, pending-task concurrency limits, active-agent quota reuse after expiry, and operator-configured task rate limits.
- Added standard A2A Agent Card projection for Hub peers, Hub status/peer management UI, and private/public Hub deployment guides in English and Traditional Chinese Taiwan.
- Added Hub environment-variable passthrough to both Docker Compose manifests so deployed managers can run closed, open, or public Hub modes without a Go or Node.js installation.
- Verified Docker deployment on `david@10.9.0.11`: open and public Hub registration, peer-ID card/send/poll/ACK flow, idempotent retry, invalid-credential rejection, and unknown-peer rejection passed; the host was restored to its original closed-mode configuration.
- Archived the completed `add-open-agent-hub-modes` OpenSpec change and synchronized its Hub registration, peer routing, runtime safety, and A2A card requirements into the main specifications.

- Added the first Hub registration HTTP surface and Manager route integration for open/public Agent enrollment, peer listing, and authenticated heartbeat.

- Added the Open Agent Hub modes change specification for closed, bootstrap-token open, and explicitly confirmed public registration.
- Added Hub mode protobuf contracts and fail-closed configuration parsing with closed mode as the default.

- Added a conservative Provider catalog covering the requested local Agent families, explicit transport metadata, readiness states, aliases, and installation hints.
- Added a Machine UI Provider catalog grid that distinguishes verified runtimes from bridge-required, Pull-only, and pending providers.
- Added sanitized Provider catalog projections that preserve transport boundaries without exposing local paths, native sessions, or secrets.
- Added the tenant-bound AgentBridge contract with bounded input/output, ordered events, lifecycle cleanup, and truthful delivery outcomes.
- Added a bounded CLI bridge foundation with explicit Codex read-only and agy stream-json command constructors.
- Added an authenticated, private-host OpenClaw OpenResponses bridge with bounded response handling and truthful failure outcomes.
- Added deterministic ACP, Gateway, and CLI bridge test doubles for cross-transport contract verification without external credentials.
- Registered the production A2A 1.0 HTTP+JSON gateway and added the A2A client compatibility guide for Codex, OpenClaw, and Antigravity bridge integrations.
- Added tenant-scoped bridge bindings and an A2A executor adapter for explicitly configured Codex, agy, and OpenClaw bridges.
- Added deterministic bridge tests for delivery outcomes, duplicate tasks, cancellation, late events, stale leases, and restart behavior.
- Added an explicit Codex ACP v2 bridge that reuses the existing ThreadExecutor and propagates tenant/task/context correlation to the isolated runtime.
- Verified the opt-in local Codex ACP v2 bridge gate with the installed `codex app-server` and local `CODEX_HOME` on 2026-08-28.
- Added an opt-in Codex ACP v2 real-runtime gate that uses the local app-server without exposing credentials.
- Added provider compatibility evidence documentation for Codex, OpenClaw, agy, and Pull-only catalog families.
- Added bridge-backed A2A client coverage for send, stream, get, list, and cancel flows.
- Added active A2A subscription coverage and a cross-tenant credential rejection gate.
- Added a shared frontend provider readiness guard so only full-loop verified runtimes can be selected for automatic execution or shown as READY.
- Updated Machine and Agent provider selectors to disable protocol-only, detected-only, broken, quarantined, and unverified runtimes.
- Added an opt-in agy CLI smoke gate for authenticated local runtime verification.
- Fixed agy CLI bridge argv construction so the prompt is passed with `--print=<prompt>` and output format is parsed by the intended command.
- Fixed the agy bridge environment allowlist to include only local user configuration directories required for its authenticated profile.
- Verified the opt-in local agy 1.1.22 bridge smoke gate and parsed its stream-json final response.
- Verified the opt-in loopback OpenClaw Gateway bridge gate on 2026-08-28; the Gateway endpoint passed while its own model fallback handled the turn.
- Added centralized frontend action-policy tests for prepare, repair, and update controls.
- Completed the provider catalog and bridge change after the full backend/frontend/proto/naming/build CI run passed (GitHub Actions run 33141040352).

### Changed

- Changed the Hub configuration default to bounded `public` mode with a default `public` Hub ID; operators can still select `closed` or bootstrap-protected `open` mode explicitly.
- Provider catalog projections now hide private paths and session identifiers, and only report automatic readiness after full-loop verification.
- A2A Gateway now fails closed when no verified provider bridge is configured; it no longer fabricates successful provider responses.
- Documented local bridge environment configuration and safety boundaries.

### Fixed

- Fixed Hub PostgreSQL registration to persist a valid empty public-card JSON document while withholding untrusted private Card content.
- Fixed Hub configuration lint coverage by parsing bounded registration, lease, quota, concurrency, and payload settings from A2A888 environment variables.

- Fixed the bridge binding idempotency test so the CI static analysis gate can evaluate both stop calls independently.
- Fixed the provider status API projection to preserve verification evidence while withholding executable paths and sensitive discovery details.
- Fixed Agent Card projections to expose provider readiness without advertising unverified transports as automatic execution.
- Fixed bridge execution to derive the organization from the authenticated caller when the A2A SDK context omits the tenant field.
- Fixed A2A live subscriptions to register before historical replay so events published during replay are not lost.
- Fixed Pi mid-turn process exits to use a consistent lifecycle error for fast-failure and cold-restart handling.
- Fixed the Machine profile IAM test to select the member-picker control within its dialog instead of relying on unstable document order.
- Fixed Codex bridge channel handling so closed result channels do not trigger a static-analysis failure.
- Fixed Provider catalog filter translations so the frontend project-rule scanner recognizes every locale key.
- Prevented embedded SPA fallback from swallowing A2A Agent Card and task routes.

All notable changes to 888a2a are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
This project records changes by calendar date and does not maintain release versions.

## [2026-08-27]

### Added

- Added an optional pinned Prometheus/Grafana Docker profile with a private-network scrape config and operation SLO dashboard.
- Added verified Provider runtime history and an integrity-checked rollback path from the Machine operator UI.
- Added PostgreSQL backup/restore/verification tooling, a disaster-recovery guide, and an opt-in Message Plane hot-channel load gate.
- Added tenant-safe correlation ID propagation through Connect handlers, response headers, and structured audit logs.
- Added tenant-scoped operation request counters and latency histograms to the Prometheus metrics surface.
- Added a bounded one-time legacy-home importer that atomically preserves machine credentials, Agent sessions, context state, and workspaces under the 888a2a home; added a migration-only server configuration reader for legacy environment keys.
- Added `--all` mode to the product-identity naming gate for repository-wide zero-legacy verification; the gate currently reports remaining legacy identifiers and Section 0.9 remains open.

- Added the verified Section 1.1 architecture baseline inventory covering all 68 fresh-install tables, API/resource families, process-local realtime paths, and migrations through 0041.
- Added an isolated tenant resource-name prototype proving same-ID resources remain organization/workspace scoped and cross-tenant misses are indistinguishable from unknown IDs.
- Added durable ACP approval wait/resume integration with action-bound intent names, tenant-scoped request reads, and atomic decision/lifecycle persistence.
- Added Organization Approval Center UI with bounded intent display, sensitive-parameter redaction, eligible-approver filtering, route registration, bilingual labels, and accessibility tests.
- Added provider-neutral billing, subscription, entitlement, usage-event, aggregate, and quota-decision contracts with PostgreSQL migrations through 1.1.43.
- Added idempotent immutable usage recording, aggregate recomputation, subscription read-only enforcement, and durable quota allow/queue/deny evaluation.
- Recorded Provider Runtime Gateway tasks 7.1–7.7 and A2A orchestration tasks 8.1–8.9 as implemented with the existing manifest, runtime, work, orchestration, approval, and 12-Agent acceptance evidence; operator runtime UI and task graph UI remain open.
- Added tenant-scoped UsageService visibility for owners and billing admins, with provider-neutral subscription/entitlement summaries and explicit read-only grace handling.

### Changed

- Extended provider preparation control messages so Manager operators can activate the previous verified runtime without turn-time downloads.

### Fixed

- Corrected A2A integration documentation to use the official HTTP+JSON `message:send`, `message:stream`, and task paths.
- Scoped Agent profile persona tests to their own Edit control, removing a parallel-suite race with the description editor.
- Replaced visible auth-page Laelia branding with 888a2a and converted the Chinese UI locale to Traditional Chinese for Taiwan, using `email` terminology.
- Updated the Chinese locale label to Traditional Chinese (Taiwan) while retaining the existing locale key for compatibility.
- Docker machine-image builds now prepare the pinned Pi runtime before compiling embedded release binaries.
- Bootstrap signup and the local test server now create an active default-organization membership, allowing IAM-protected operations immediately after first login.
- Backup and restore tooling now works on Docker-only hosts by using the Compose database container when PostgreSQL client binaries are unavailable.
- Backup checksum sidecars now compare stable hash values independent of the backup directory path.
- Fixed frontend locale key ordering so the project-rules gate passes in GitHub Actions.
- Fixed LINE connector tests to pass explicit contexts required by the CI staticcheck gate.

### Security

- Docker Compose now requires a private database password from `.env` and keeps PostgreSQL off the host network.
- Bound encrypted connector credentials to their tenant and installation with AES-GCM associated data, and added explicit revoke/uninstall primitives.

### Fixed

- Fixed connector vault tests to pass explicit contexts required by the CI staticcheck gate.
- Added the versioned Connector v1 contract and capability matrix, tenant-scoped AES-GCM credential vault with rotation metadata, and explicit external identity mappings with no display-name merging.
- Added the Connector inbound verification/normalization pipeline, which persists only authenticated tenant envelopes before asynchronous routing.
- Added per-installation outbound connector delivery scheduling through the durable outbox, retry/terminal classification, explicit bridge policy, and tenant-scoped delivery-divergence records.
- Added tenant-admin Connector Status API/UI with installation capabilities, health, pending delivery, and dead-letter projections.
- Added the first LINE connector adapter and decision record with official raw-body signature verification, event dedup/order handling, reply/push delivery, retry keys, and safe failure classification.
- Added tenant-admin connector install/uninstall RPCs with bounded credential input, encrypted vault rotation, and tenant-scoped credential revocation.
- Added LINE typed media and validated interactive outbound payloads, retry/terminal HTTP tests, and explicit group/lifecycle mapping with documented edit fallback.
- Added cross-connector capability fallback tests and an operations index linking deployment, Agent Network, LINE, A2A, and migration runbooks.
- Added the dated security review covering tenant isolation, webhook signatures, vault binding, runtime sandbox, approval binding, and explicit release blockers.
- Hardened the reminder detail test to await its asynchronous thread-opening effect under the full parallel frontend suite.
- Added a tenant-safe observability context contract for organization/correlation fields and an initial SLO/runbook document; dashboard provisioning remains environment-specific.
- Added transactional connector raw-payload retention redaction with tenant-scoped legal holds and auditable retention outcomes; full cross-store retention remains open.
- Added the human-facing A2A task graph/trace view with collapsible delegation descendants, status, requester/delegate, artifacts, approvals, budget, and failure details.
- Accepted the runtime approval architecture spike after fake ACP allow/deny/expiry/changed-intent tests and durable wait/resume evidence passed.
- Accepted the canonical connector envelope prototype after LINE, Slack, and Web Widget duplicate/out-of-order fixtures converged deterministically.
- Added an official A2A Go SDK streaming interoperability test; authenticated tenant routing remains an open spike item.
- Added an injectable authenticated A2A tenant-routing boundary and accepted the official SDK Card/send/stream/get/list/cancel interoperability spike.

## [2026-08-26]

### Added

- Added sequence-aware Native Web message merging so reconnects and replica-delivered out-of-order deltas render by durable room version.
- Added organization-scoped workspace loading to the web store and organization switcher so tenant workspace context is refreshed after every switch.
- Added a durable per-Organization collaboration rollout selector with LEGACY, DUAL, and MESSAGE_PLANE modes, including a fail-safe legacy fallback and native MessagePlane read/write adapter.
- Added migration `0038##collaboration-rollout.sql` and a cumulative fresh-install schema entry for reversible native chat cutover.
- Added a live PostgreSQL rollout gate covering independent tenant switching and rollback between collaboration paths.
- Recorded GitHub Actions evidence for OpenSpec task 4.10 after the per-Organization collaboration path switching and rollback gate passed in run `32950969518`.
- Recorded GitHub Actions evidence for OpenSpec tasks 5.1 and 5.2 after the full Native Web collaboration and tenant management frontend suite passed in run `32951477094`.
- Added a tenant-scoped conversation execution event ledger for Agent start, steer, cancel, and completion lifecycle records with idempotent terminal transitions.
- Added ApprovalPolicy, ApprovalRequest, ApprovalDecision, and BoundAction protobuf contracts with round-trip and deterministic state-transition tests.
- Added an explicit GitHub Actions Approval contract gate for protobuf round-trip and lifecycle transition coverage.
- Added organization-scoped Web Widget configuration and signed short-lived visitor bootstrap sessions with tenant and expiry validation.
- Hardened approval intent hashing with canonical JSON normalization and verified decision-to-request intent binding.
- Added a live PostgreSQL approval schema gate for nonce generation, tenant foreign keys, and immutable request/decision records.
- Added a public JSON Web Widget bootstrap endpoint with bounded request bodies, no-store responses, and generic failure messages.
- Added exact Web Widget origin allowlists, CSP frame-ancestor responses, and tenant/client bootstrap rate limiting.
- Added a reusable Web Widget conversation component with attachment handling, human handoff, light/dark/high-contrast themes, bilingual labels, keyboard interaction, and accessibility semantics.
- Added deterministic approval approver resolution across active users, groups, and Organization roles, excluding suspended/invited members and requester conflicts.
- Added deterministic Approval lifecycle evaluation for quorum, deny, expiry, cancellation, supersession, execution, duplicate decisions, intent binding, and timeout escalation.
- Hardened approval request creation to require a positive quorum instead of accepting an unusable zero-approval request.
- Recorded GitHub Actions evidence for OpenSpec task 6.4 after the deterministic approval state-machine gate passed in run `32957057234`.
- Updated the WuKongIM health probe to support the current official image's `/health` endpoint after `/readyz` returned 404 on the controlled VM; full production readiness remains pending.
- Recorded GitHub Actions evidence for OpenSpec tasks 5.5–5.7 and 6.3 after Widget security/UI and approval approver gates passed in run `32956390948`.
- Excluded the Web Widget API path from embedded SPA fallback so bootstrap requests always receive JSON responses.
- Recorded GitHub Actions evidence for OpenSpec tasks 5.3 and 6.1 after the conversation execution lifecycle and Approval contract gates passed in run `32952769187`.
- Recorded GitHub Actions evidence for OpenSpec tasks 5.4 and 6.2 after Web Widget bootstrap and PostgreSQL approval schema gates passed in run `32954034076`.
- Added tenant-scoped MessagePlane reconciliation that repairs canonical/projection and membership drift while recording unknown memberships as quarantine audit records.
- Added message moderation policy evaluation for bounded edit/recall, moderator-only redaction, tenant checks, legal-hold projection, and audit-safe mutation decisions.
- Added explicit presence, typing, delivery-receipt, and read-receipt capability contracts with fail-closed unsupported results and CI coverage.
- Recorded GitHub Actions evidence for OpenSpec tasks 4.7 and 4.8 after moderation/legal-hold and capability contract gates passed.
- Added transactional MessagePlane dual projection rows for text, attachments, mentions, thread roots, reactions, and tenant-bound projection cursors, with a PostgreSQL parity gate.
- Recorded GitHub Actions evidence for OpenSpec task 4.5 after the PostgreSQL MessagePlane dual projection gate passed.
- Recorded GitHub Actions evidence for OpenSpec task 4.6 after the PostgreSQL message cursor replay gate passed per-device and per-Agent recovery checks.
- Added tenant-bound per-device user cursors and Organization-scoped Agent cursors with a PostgreSQL reconnect/replay gate for independent device progress and monotonic acknowledgements.
- Added the internal WuKongIM MessagePlane adapter with private-network URL validation, redirect blocking, tenant/cursor checks, message send/history/membership mapping, and an opt-in real-service readiness gate.
- Added the WuKongIM adapter decision record with internal endpoint boundaries and official API references; the real production-readiness benchmark remains pending until a controlled service is available.
- Added a durable PostgreSQL MessagePlane with tenant-scoped message identity, concurrent per-conversation sequencing, retry deduplication, resumable history cursors, membership projection, and append-only collaboration event projections.
- Added a PostgreSQL MessagePlane identity integration gate covering concurrent append order, global message IDs, idempotent client retries, and cross-tenant cursor rejection.
- Recorded GitHub Actions evidence for OpenSpec tasks 4.3 and 4.4 after the PostgreSQL MessagePlane identity gate and collaboration projection tests passed.
- Added a shared PostgreSQL command-event wake hub and replay integration gate; slow or disconnected watchers recover every durable event by sequence while local Dispatcher delivery remains low-latency.
- Added one PostgreSQL/API Organization tenancy isolation gate covering two-tenant human switching and cache invalidation, service-account audit requester/executor evidence, live group permission changes, indistinguishable cross-tenant denial, tenant key isolation, and suspended/closed write rejection across conversation, connector, A2A, and runtime session paths.
- Added a gated PostgreSQL assignment integration test covering create/update/remove outbox intents, ordered replay, idempotent re-submit, cumulative ACK, and post-ACK empty replay.
- Added a dedicated verbose GitHub Actions assignment replay gate so durable Machine delivery evidence is visible in CI logs.
- Added a PostgreSQL-backed shared room notifier with a peer-replica integration gate for cross-Manager conversation wakeups.
- Added tenant-scoped PostgreSQL nonce replay storage and a shared-consume integration gate for multi-Manager heartbeat replay protection.
- Recorded CI evidence for completed OpenSpec tasks 3.5 and 3.6, including cross-replica room notifications and shared nonce replay rejection.
- Added a dedicated tenant queue fairness CI gate and recorded OpenSpec task 3.8 evidence for bounded per-Organization outbox admission.
- Recorded GitHub Actions evidence for completed OpenSpec task 3.8 tenant queue fairness verification.
- Recorded CI evidence for completed OpenSpec task 3.4, including PostgreSQL durable assignment replay and ACK verification.
- Added durable Machine assignment delivery over MachineChannel, including full-log replay after process restart, ordered delta replay after reconnect, idempotent reducer application, and cumulative ACK handling.
- Added MachineChannel durable assignment replay/ACK messages and Manager-side assignment outbox delivery with per-Organization queue and concurrency limits.
- Added tenant-scoped membership administration RPCs/UI, delegated requester/executor audit evidence, composite Organization IAM bindings, collaboration projection tenant columns, and cache/S3 isolation guards.
- Added a real PostgreSQL Organization tenancy migration test covering existing-row default backfill plus tenant foreign-key and workspace uniqueness enforcement.
- Recorded PostgreSQL CI evidence for Organization fresh install, upgrade, existing-row backfill, foreign-key rejection, and uniqueness enforcement; OpenSpec tasks 2.2–2.4 are now checked.
- Added Product Identity Inventory document (`docs/product_identity_inventory.md`) mapping all legacy identifiers to approved `888a2a` targets and shell-safe `A2A888_` environment variables.
- Published draft Section 1 Architecture Decision Records (`docs/decisions/1.1-single-workspace-inventory.md` through `docs/decisions/1.8-saas-vs-byoc-scope.md`). External WuKongIM, connector, approval, and tenant integration evidence remains pending.
- Added multi-tenant Organization, Workspace, OrganizationMembership, and TenantPrincipal resource contracts in Protobuf (`proto/v1/a2a888/organization.proto`).
- Added `OrganizationService` Connect RPC service and handler (`backend/manager/api/v1/organization_service.go`) supporting `ListOrganizations`, `GetOrganization` (with indistinguishable denial against tenant probing), `SwitchOrganization`, `ListWorkspaces`, and `ListMemberships`.
- Added request header tenant resolution (`X-Organization-ID`, `X-Tenant-ID`) in auth interceptor (`backend/manager/api/auth/auth.go`), injecting active tenant context to all downstream RPCs.
- Enforced strict Agent tenant isolation and active owner verification in IAM evaluator (`backend/manager/component/iam/manager.go`).
- Wired `TenantObjectKey` S3 prefix isolation to production upload handlers (`channel_file_service.go`, `user_avatar_service.go`, `agent_avatar_service.go`).
- Added database migration `0028##organization-tenancy.sql` and `LATEST.sql` creating `organizations`, `workspaces`, `organization_memberships` tables, and adding foreign key indexes and `organization_id` columns across `file`, `task`, `audit_log`, `api_provider`, `user_group`, and `reminder`.
- Added `TenantCacheKey` and `TenantProjectionKey` helpers in `store` ensuring multi-tenant isolation for in-memory caches and localized data projections.
- Added static contract tests for default Organization backfill, collaboration resource foreign keys/indexes, IAM lifecycle matrix evaluation, adversarial input rejection, and S3 object key prefix collision resistance. Real PostgreSQL and cross-tenant integration tests remain pending.
- Added Go `OrganizationStore` (`backend/manager/store/organization.go`) providing transactional organization CRUD, slug lookup, workspace management, membership queries, and comprehensive unit tests.
- Added tenant-aware IAM permission evaluator (`CheckTenantPermission`, `CheckOrganizationActive`, `EvaluateMembershipPermission`) in `backend/manager/component/iam/manager.go` enforcing lifecycle states and role boundaries (strictly rejecting `INVITED` and `SUSPENDED` memberships).
- Added frontend `OrgSwitcher` component mounted into `DesktopSidebar` and `MobileSidebar` navigation (`frontend/src/components/sidebar.tsx`) with active tenant switching, suspended banner, and cache clearing on tenant switch.
- Added frontend `OrganizationSlice` (`frontend/src/stores/organization.ts`) with active organization selection, membership state tracking, and unit tests.

### Changed

- Changed command-event watchers to subscribe to shared replica wakeups and replay persisted rows after the last sequence cursor, closing local live-buffer drop and cross-Manager delivery gaps.
- Routed Organization switching through a Store wrapper that invalidates the authenticated user cache after the persisted default tenant changes.
- Added active-Organization guards to A2A work/context creation and Agent session creation so suspended or closed tenants cannot create durable work or runtime sessions.
- Changed command-event watchers to re-read persisted events after subscribing and deduplicate by sequence, closing the historical/live race during reconnect.
- Added a dedicated verbose GitHub Actions PostgreSQL migration gate so fresh install, Organization upgrade, existing-row backfill, foreign-key, and uniqueness evidence is visible in CI logs.
- Renamed binaries (`build/888a2a`, `888a2a-machine`), CLI commands, Docker image targets (`888a2a/manager`, `888a2a/machine`), and build scripts (`scripts/build_888a2a.sh`, `scripts/build_888a2a_manager_docker.sh`, `scripts/build_888a2a_machine_docker.sh`) while providing backwards-compatible invocation wrappers.
- Renamed environment variables (`A2A888_PG_URL`, `A2A888_ALLOWED_ORIGINS`, `A2A888_COOKIE_SAMESITE`, `A2A888_MANAGER_URL`, `A2A888_DAEMON_SOCKET`, `A2A888_SESSION_TOKEN`, `A2A888_AGENT`, `A2A888_COMMAND`, `A2A888_TEST_CACHE`), home directory (`~/.888a2a`), socket paths, cookies (`888a2a-access-token`), headers (`X-888a2a-Agent`), and UI storage keys (`888a2a-sidebar-collapsed`, `888a2a.language`, `888a2a_oauth_state_`) with dual-read fallback compatibility.
- Updated UI localization files (`frontend/src/locales/en-US.json`, `frontend/src/locales/zh-CN.json`), frontend command helpers (`machine-token.ts`, `agent-token.ts`, `oauth.ts`), documentation (`docs/deploy.md`, `docs/deploy_zh.md`, `docs/test-server.md`), developer guides (`AGENTS.md`), and testserver launcher (`tools/testserver/`, `scripts/test-server.sh`, `scripts/build_test_server.sh`) to `888a2a` branding and `A2A888_` environment variables while preserving required upstream license/copyright attributions.
- Established wire-compatibility strategy for Protobuf services preserving legacy service package namespaces for backwards compatibility while exposing new multi-agent/organization capabilities under `proto/v1/a2a888/` (`a2a888.v1`) and generating code to `backend/generated-go/a2a888`.
- Updated authentication and permission evaluators to recognize both `888a2a.*` and legacy tokens and permission prefixes seamlessly.
- Migrated Go module path and package references repository-wide from `github.com/Ranxy/laelia` to `github.com/tbdavid2019/888a2a` across `go.mod`, 299 Go source files, `.proto` files, build scripts, Dockerfiles, and linter settings.
- Synchronized OpenSpec main specifications (`a2a-agent-network`, `agent-network-safety`, `agent-runtime-foundation`, `product-identity-migration`) and archived completed change `build-888a2a-agent-network-foundation`.

### Fixed

- Fixed approval policy persistence so omitted approver and escalation lists are stored as empty PostgreSQL arrays instead of NULL.
- Fixed native MessagePlane history error handling so CI lint and runtime failures are both surfaced instead of leaving an ineffectual error assignment.
- Fixed MessagePlane reconciliation to close canonical message result rows before querying projections in the same PostgreSQL transaction, preventing pgx re-entrant row errors.
- Fixed fresh-install migration ordering so the MessagePlane dual projection foreign key is created only after the canonical message table exists.
- Corrected the PostgreSQL message cursor integration fixture to acknowledge the first persisted room sequence instead of assuming conversations start at sequence zero.
- Fixed new conversation IAM policy writes so the policy transaction carries the active Organization and satisfies tenant foreign-key isolation.
- Fixed PostgreSQL type inference for live Organization group permission checks so workspace-scoped grants resolve correctly on PostgreSQL 16.
- Fixed a Pi session lifecycle race where a prompt response arriving during process exit could re-mark a reaped session as warm; added regression coverage for cold restart state.
- Fixed production tenant-header authorization by exposing organization membership lookup on the real Store implementation, and removed legacy procedure literals from auth tests so the naming gate remains green.
- Added bounded fair tenant queueing and wired per-Organization admission limits into outbox workers.
- Made legacy machine state migration copy an existing legacy home into `.888a2a` atomically before startup continues.
- Updated the active Dockerfiles and pi build documentation to use `A2A888_*` variables and `888a2a` runtime targets while retaining explicit legacy aliases.
- Added the tenant-scoped durable event envelope and PostgreSQL outbox schema with idempotency, claim, acknowledgement, retry, and dead-letter states; real PostgreSQL worker recovery remains an integration gate.
- Added the tenant-scoped connector inbox schema and idempotent external-event recording API; real webhook adapter fixtures remain an integration gate.
- Added an idempotent outbox worker loop with claim, handler, acknowledgement, retry, and backoff behavior; multi-worker PostgreSQL crash recovery remains an integration gate.
- Added the internal MessagePlane contract and deterministic fake-engine tests for tenant-scoped credentials, append/history cursors, deduplication, membership projection, and health.
- Connected Machine assignment persistence to the durable outbox in the same database transaction; replay/ACK behavior remains covered by the existing reducer tests while real multi-replica recovery remains pending.
- Added authorized dead-letter replay with tenant-scoped outbox reconciliation records.
- Added active-Organization write guards to Connector inbox and durable A2A create/update paths so suspended or closed tenants cannot enqueue new work.
- Added frontend compatibility resolution for both `888a2a.*` and legacy permission namespaces during the identity migration.
- Added PostgreSQL integration gates for outbox lease reclaim, connector event deduplication, and dead-letter replay/reconciliation.
- Added a bounded per-Organization execution limiter with deterministic fairness tests.
- Wired the bounded tenant queue into OutboxWorker so claimed events are delivered in fair per-Organization order before acknowledgement.
- Loaded the persisted default Organization, Agent tenant, workspace, and Machine tenant fields into runtime models before authorization and tenant-aware object-key generation.
- Added resource-level Organization checks for Agent, Machine, Conversation, File, Command, and Reminder IAM targets.
- Restricted Organization membership listing to active owners and admins, and rejected unknown active-organization candidates.
- Revalidated Organization task progress so only evidence-backed work remains checked in OpenSpec.

### Removed

- Removed obsolete upstream design documents in `docs/plan/` in favor of OpenSpec specifications and `docs/guide/` operator documentation.

## [2026-08-25]

### Added

- Added durable per-Machine assignment storage and event logging in PostgreSQL (`machine_assignments` & `machine_assignment_events`) with strictly monotonic sequence numbers, idempotency keys, and transaction boundary integrity.
- Added monotonic assignment stream cursor persistence (`state.LastAckCursor`) and replay protocol (`ApplyAssignmentReplay`) with gap/regression validation in `MachineClient`.
- Added idempotent Machine assignment apply (`ApplyAssignmentEvent`) preventing duplicate runners and zombie processes.
- Added full-roster reconciliation (`ReconcileRoster`) converging stale configs and reaping untracked zombie runners to authoritative high watermark and revision.
- Added per-Agent workspace path confinement (`ConfinePathToAgentWorkspace`), strict ownership assertion (`AssertAgentOwnership`), and environment isolation (`BuildIsolatedEnvironment`) preventing cross-Agent data or credential leakage across concurrent agents.
- Added Machine capacity and live Agent availability reporting (`IsAgentReadyForWork`, `GetAgentAvailability`, `GetCapacityReport`), advertising readiness only when agents and hosting machines are healthy, connected, and under saturation limits.
- Added multi-agent runner concurrency, timeout, cancellation, and crash isolation verification ensuring peer runners continue unperturbed when an individual agent times out or crashes.
- Added strict manifest digest calculation (`ComputeManifestDigest`) and validation across NPM, System, Embedded, and Custom runtime providers.
- Added runtime preparation metadata tracking (`.runtime_meta.json`) recording identity digest, manifest digest, package SRI integrity, binary sha256, size, and preparation timestamp.
- Added disk binary tamper detection and automatic isolation to quarantine directory (`quarantine/<identity_digest>.<timestamp>`) with path traversal protection.
- Added retry capability for failed runtime preparations.
- Added `RuntimeStatus` (`READY`, `BROKEN`, `QUARANTINED`, `UPDATE_AVAILABLE`, `DETECTED`) and `CompatibilityLevel` evidence fields to `AgentProviderInfo` proto definitions and manager validation.
- Added session launch fingerprint validation binding provider version, manifest digest, package integrity, runtime cache identity, and binary sha256.
- Connected Machine runtime preparation to Agent launch so ACP sessions use the verified local executable and runtime identity metadata.
- Added npm lockfile version and SRI verification before a package can become READY.
- Added system executable version probing and local executable resolution for system, embedded, and custom runtime manifests.
- Added tenant-ready A2A 1.0 HTTP+JSON gateway with standard protocol version negotiation (`A2A-Version`) and official SDK compatibility (`github.com/a2aproject/a2a-go/v2`).
- Added Agent Card projection from agent metadata, provider capabilities, and operational readiness, omitting disabled and private skills.
- Added authenticated Agent Directory service with tenant isolation, skill filtering, and live readiness state reporting.
- Added PostgreSQL durable storage for A2A work contexts, work records, artifact references, and monotonic event logs (`a2a888_work`, `a2a888_work_context`, `a2a888_work_artifact`, `a2a888_work_event`).
- Added idempotent send-message acceptance, durable work creation before acknowledgement, and lost response retry safety.
- Added get-task and tenant-isolated list-tasks with cursor pagination and peer work isolation.
- Added event broker with durable event log replay from sequence markers and live subscription delivery across streaming clients.
- Added terminal-state idempotent task cancellation preventing corruption of completed work.
- Added additive projections linking A2A delegation, states, and artifacts to conversation and task message threads.
- Added Manager restart recovery for active work, safely resuming or transitioning interrupted tasks without duplicate execution.
- Added 888a2a Agent tools (`PeerList`, `PeerGet`) for peer and skill discovery with Agent Card capabilities and verified operational readiness (`READY`, `BUSY`, `OFFLINE`, `UNAVAILABLE`).
- Added idempotent A2A task sending tool (`TaskSend`) supporting context ID, parent delegation edges, budget constraints, trace correlation, and target wake-up without polling.
- Added audit-safe A2A delegation, status update, and terminal outcome projections for source task threads (`FormatThreadSummary`, `FormatDelegationSummary`, `FormatStatusUpdateSummary`, `FormatResultSummary`) exposing peer, state, trace, and artifacts while strictly excluding hidden reasoning and secrets.
- Added parent/child work edges and cycle detection (`CycleDetector`, `TaskGraph`) rejecting direct and indirect delegation cycles before commit.
- Added delegation depth, child count, fan-out, concurrency, retry, and token/work-unit budget enforcement (`ValidateDelegationLimits`, `ValidateFanOutLimit`, `ValidateConcurrencyLimit`, `ValidateBudgetAvailability`, `AllocateChildBudget`) returning durable policy-limit events.
- Added parallel fan-out coordinator (`ExecuteFanOut`) supporting `ALL_SUCCESS`, `PARTIAL_FAILURE`, `QUORUM`, and `FIRST_SUCCESS` join policies, concurrency bounds, timeout cancellation, and deterministic index-aligned aggregation of peer specialist results.
- Added root tree cancellation propagation (`CancelWorkTree`, `EnsureTerminalState`) terminating active subprocess runtimes, blocking new child delegations, and driving all descendants to observable terminal states.
- Added focused runtime safety policy (`RuntimePolicy`, `DefaultRuntimePolicy`, `EvaluateACPPermission`) replacing unconditional ACP permission approvals with default-deny rules for unapproved shell, write, network, secret, and side-effecting MCP operations.
- Added canonical path confinement (`ValidatePathConfinement`) for configurable workspace-read access, strictly denying directory traversal, symlink escapes, and cross-Agent workspace probes.
- Added Agent Network audit and trace recording (`TraceRecorder`, `SanitizeMetadata`) capturing discovery, delegation, runtime session, permission, budget, retry, cancellation, and terminal outcome events while scrubbing credentials and hidden reasoning.
- Added comprehensive 12-Agent acceptance test suite (`TestTwelveAgentAcceptanceGate`) verifying 2-Machine topology, 10-specialist fan-out/join, Manager restart recovery, Machine disconnect/reconnect cursor replay, lost response deduplication, cancellation propagation, and cross-Agent security isolation.
- Published the 888a2a Agent Network Operator Guide (`docs/guide/agent-network-operator-guide.md`) detailing architecture, environment variables, provider manifests, security defaults, step-by-step deployment, and troubleshooting runbooks.
- Added top-level multi-stage `Dockerfile`, `docker-compose.yml`, and `docker-compose.example.yml` for zero-Go server deployment.
- Published the Docker Deployment & Installation Guide (`docs/guide/docker-deployment-guide.md`) with one-command startup, volume persistence, and PostgreSQL maintenance runbooks.
- Added the 888a2a project README and Traditional Chinese README with the
  project direction, upstream attribution, roadmap, and major TODO areas.
- Added GitHub Actions CI for Agent Network naming checks, Go lint/tests/build,
  and frontend format/lint/type-check/tests/build.
- Added Node.js 24 as the frontend CI and release workflow runtime.
- Added SLSA generic provenance generation for release binaries.

### Changed

- Updated Agent prompt, communication guide, and re-anchor instructions to use A2A tasks for work delegation while retaining Channel/DM for conversational collaboration, and explicitly rejecting direct process control, shared memory, and busy-polling assumptions.
- Updated Claude Code provider manifest to pinned `@agentclientprotocol/claude-agent-acp@0.70.0` with verified SRI integrity sha512 hash and eliminated turn-time npx download fallback.
- Updated Manager API provider validation to prohibit quarantined, broken, and unverified detected-only providers from automatic execution.
- Updated Manager frontend UI to display runtime status and compatibility evidence badges and disable unusable providers from selection.
- Updated Dispatcher to check live machine connection, command in-flight saturation, and administrative status before routing work to agents.
- Established `tbdavid2019/888a2a` as the public repository while retaining
  `Ranxy/laelia` as the upstream source.
- Normalized existing frontend imports so the Biome CI check passes.

### Fixed

- Made the tampered Agent JWT test modify the payload reliably instead of
  changing a Base64URL signature character whose unused bits may decode to the
  same bytes.

## How to update this file

Add every meaningful change directly to the section for today's date (`## [YYYY-MM-DD]`) before committing.
Do not use `[Unreleased]`; all entries are organized strictly by date.
