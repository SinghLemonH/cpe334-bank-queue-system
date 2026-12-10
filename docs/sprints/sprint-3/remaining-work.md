# Final status of the remaining work (Final Delivery)

**First written:** 27 Nov 2026 (plan Issue S3-2) as the remaining work after `v0.5.0-rc1` · **Rewritten:** 10 Dec 2026 (#60, S3-4) as a final status table · **Final release:** `v1.0.0`, submitted Sun 13 Dec 2026
**Owners:** A = SinghLemonH (Wichitchai Suwanno), B = WATHITx (Wathit Tritsananawakit)

Every item from the 27 Nov list is either **Done** (with the evidence) or **Disclosed** (not done, and written in `docs/known-limitations.md` or the traceability coverage gaps). Items that run on the deployed `v1.0.0` are **Scheduled** with their Issue until the final PDF records them. Nothing is dropped silently.

| Item | Final status | Evidence or disclosure | Owner |
|---|---|---|---|
| F-10 Service summary (AC-61..AC-64) | Done | PR #63 (Issue #59): API, `/operator/summary`, TEST-61..TEST-64 + UT-09; TDD red `518e623`, green `fb74d35` | A |
| F-10 AC-65 summary UI | Scheduled (manual, D-33) | Deployed `v1.0.0` check in S3-6 (#62) | A |
| F-11 AC-66 access sweep | Done | `apps/api/test/integration/f11-access-sweep.spec.ts`, 65 cases, Passed (traceability R4) | B |
| F-11 AC-67 NFR-06 latency | Done | `docs/sprints/sprint-3/evidence/TEST-67-latency.txt`: p95 13.1 ms < 500 ms (local) | B |
| F-11 AC-69 loading, empty and error states | Disclosed (Incomplete) | `TEST-69-checklist.md`: 10 of 17 cells present, 7 EN only (UI-01..UI-07); no UI fixes (D-33) | B |
| F-11 AC-68 NFR-04 on the final release | Scheduled | Ticket on rc1 before the release merge (S3-5, #61), checked on `v1.0.0` (S3-6, #62) | A (ticket), B (check) |
| F-11 AC-70 final regression | Scheduled | Final staging regression + CI on the `v1.0.0` merge commit (S3-5, #61) | A |
| F-09 AC-60 priority badge (manual) | Scheduled | Not recorded on rc1; deployed `v1.0.0` check in S3-6 (#62) | A |
| F-05 AC-41 no-show button (manual) | Scheduled | Deployed `v1.0.0` check on queue L in S3-6 (#62) | B |
| F-08 AC-54 open/close and end-of-day (manual) | Scheduled | Deployed `v1.0.0` check on queue **L** only in S3-6 (#62) | B |
| NFR-04 persistence across the rc1 redeploy | Disclosed | Not recorded; replaced by AC-68 on `v1.0.0` | A |
| DEF-02 join during end-of-day | Disclosed | Accepted known limitation, workaround documented | – |
| Q-01, Q-02 (priority age and streak, no-show grace) | See SRS section 11 | Configurable defaults; TA answer status in SRS v1.3 | A |
| UAT re-tests (Lab 6 #39, #40) | Scheduled | Independent UAT on `v1.0.0` (S3-6, #62), recorded in the final PDF | A + B |
| Version label `1.0.0` | Done | Last commit of PR-2 (three files) | B |
| Final docs (SRS, SDS, features, traceability, STS, limitations, contributions, AI use, README) | Done | PR-2 (#60) | B |

## Rules kept to the end

- Nothing is merged into `main` except the `v1.0.0` release PR, and a `v1.0.1` release only for a Critical or High defect found in UAT.
- Code freeze when PR-2 is merged (Fri 11 Dec 23:59). After that only the release PR, and a fix PR for a Critical or High defect.
- A test is never reported as Passed without a run; Incomplete and Scheduled items stay visible in the PDF.
