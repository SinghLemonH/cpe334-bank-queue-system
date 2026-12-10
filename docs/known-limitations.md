# Known limitations

Updated 10 Dec 2026 for the final release `v1.0.0` (27 Nov 2026: release candidate `v0.5.0-rc1`). The Sprint 1 list is kept below as it was written, with a note where a later sprint removed the limitation.

These are things the release does not do. They are not defects in the rules that were implemented.

Decisions that stay in the decision log, and are not limitations:

- A closed queue still accepts call, start, complete and no-show for an entry that already exists (D-08, BR-09). Closing a queue only rejects a new join.
- An active entry from an earlier Bangkok date does not block the customer or the operator today (D-13). End-of-day expires only **today's** WAITING and CALLED entries (D-27); entries from earlier days are left as they are.
- End-of-day does not touch a SERVING entry (D-27); the operator completes it.

## At the final release (`v1.0.0`, updated 10 Dec 2026)

| ID | Limitation | Effect | Workaround or plan |
|---|---|---|---|
| UI-01..UI-07 | Seven UI states show English text only (AC-69, TEST-69): loading on `/login` ("Signing in..."), `/queues`, `/my-ticket`, `/operator`; empty on `/queues` ("No service queues are available."), `/my-ticket` ("You have no ticket today."), `/operator` ("No queues are assigned to you."). | The state is shown and understandable, but the Thai line is missing. Every error state is bilingual; `/operator/summary` and `/board` are complete. Severity Low. AC-69 is reported as **Incomplete**. | No UI fixes in the final week (D-33). Evidence: `docs/sprints/sprint-3/evidence/TEST-69-checklist.md`. |
| DEF-02 | A join that commits while end-of-day is running can leave one WAITING entry after end-of-day finishes (the join started before the queue was closed). | The queue is closed, but one ticket stays WAITING. | Run end-of-day again; it expires the leftover. Accepted, not fixed in scope. |
| Q-01, Q-02 | The priority age (60), streak limit (3) and no-show grace (2 minutes) are working defaults; see the SRS section 11 for the TA answer status. | The rules may change. | All three are environment variables (`PRIORITY_AGE`, `PRIORITY_STREAK_LIMIT`, `NO_SHOW_GRACE_MINUTES`). |
| Manual UI checks | AC-41 (no-show button), AC-54 (open/close and end-of-day), AC-60 (priority badge) and AC-65 (summary page, D-33) are checked by hand on the deployed `v1.0.0`, not by an automated test. | | Their rules are covered by passing API and unit tests (AC-37..AC-40, AC-50..AC-53, AC-55..AC-59, AC-61..AC-64). |
| Latency | NFR-06 was measured on a local stack (p95 13.1 ms, TEST-67), not on Cloud Run + Supabase. | The production number is unknown; a cold start or the database round trip can be slower. | The measurement script is local only by design (it creates test users). |
| People ahead | For a REGULAR ticket, people ahead counts every waiting PRIORITY ticket, so it is an estimate: the anti-starvation rule can call a REGULAR ticket earlier (SRS A-06 v2). | The number can drop by more than one at a time. | Accepted by design. |
| Board refresh | `/board`, `/my-ticket` and `/operator` update by polling (every 5 seconds); there is no push channel (A-07). | Up to a few seconds of delay. | Accepted. |
| CSRF | No CSRF token; state-changing requests rely on the `SameSite=Lax` session cookie (SDS 5.5). | | Hardening option. |
| Rate limiting | The API has no request throttling (no `@nestjs/throttler`). | Login and join can be called repeatedly by a signed-in or anonymous client. | Hardening option; Cloud Run limits instances. |

Removed since the release candidate: **F-10** (service summary, done in PR #63) and **F-11** (access sweep TEST-66, latency TEST-67 and the AC-69 checklist, done in PR-2 for #60).

## Technical debt (final)

| ID | Debt | Where | Why it was left |
|---|---|---|---|
| TD-01 | `callNext` relies on the row lock inside its transaction and does not also check that the `UPDATE` changed a row (`start` and `complete` do). | `apps/api/src/application/service-desk.service.ts` | Recorded in the PR #20 review; covered by the concurrency tests TEST-24 and TEST-59. |
| TD-02 | Prettier is configured but not enforced in CI; several files are not formatted. | repository | Formatting only; enforcing it now would touch many files right before the release. |
| TD-03 | The API workspace has no lint script; only the web app runs `next lint` (deprecated in Next 15, to be moved to the ESLint CLI). | `apps/api/package.json`, `apps/web` | Type checking (`nest build`, `tsc`) and tests run in CI. |
| TD-04 | `dotenv.config()` reads `.env` from the current directory, so workspace scripts run from `apps/api` do not see the root `.env` unless the variables are exported in the shell. | `apps/api/src/main.ts`, `data-source.ts`, seeds | Documented in the README; CI and Cloud Run set the variables directly. |
| TD-05 | The UI-state capture (`apps/web/ui-states/`) and the latency script are run by hand and are not part of CI. | `apps/web/ui-states/`, `scripts/latency.mjs` | Manual evidence by decision (D-33); the latency script creates users and must stay local. |
| TD-06 | UI-01..UI-07 (above): seven untranslated loading and empty texts. | `apps/web/src/app/...` | D-33. |

## Not in Sprint 1 (written 8 Nov 2026)

- No customer cancel, no operator no-show, and no end-of-day job. `EXPIRED` exists in the schema and is not reachable. *(Done in Sprint 2: F-04, F-05, F-08.)*
- No counters, no public board, and no priority lane. Every Sprint 1 ticket is `REGULAR` and ordering is FIFO by `seq`. *(Counters and board in Sprint 2: F-07, F-06; priority lane in Sprint 3: F-09.)*
- Ticket status on `/my-ticket` and the operator desk updates by polling every 5 seconds. There is no realtime channel.
- No CSRF token. State-changing requests rely on a `SameSite=Lax` session cookie. This is the decision recorded in the project context (section 10), and a token remains a later hardening option.
- No application Docker image, no GitHub Actions pipeline, and no GCP deployment. Those are Lab 5. Sprint 1 runs on local Docker Postgres only. *(Done in Lab 5, `v0.2.0-lab5`.)*

## Acceptance criteria

No Sprint 1 acceptance criterion was dropped or marked "planned, not executed". AC-05, AC-12 and AC-29 are implemented and have tests. If a later run of the tagged commit fails or skips a test, that count is the one printed by `scripts/evidence.mjs` and by Playwright. It is attached to the GitHub Release. It is not copied into this file.

No Sprint 2 acceptance criterion was moved to Sprint 3. AC-41 and AC-54 are manual checks by design (Sprint 2 STS section 1).

## Residual note from review of F-03

Moved to the technical debt table above as TD-01.
