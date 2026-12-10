# Contributions (Sprint 1)

Student A is SinghLemonH (Wichitchai Suwanno). Student B is WATHITx (Wathit Tritsananawakit). "Review" below is a comment or an approval on the PR by the other student. A few PRs were merged from a comment rather than a formal GitHub Approve review; those are marked.

| Plan | GitHub issue | PR | Author | Reviewer | What |
|---|---|---|---|---|---|
| 1 | #4 | #14 | A | B, approved | Baseline docs, Parts A-D |
| 2 | #5 | #15 | B | A, comment then merge | Sprint 1 contracts, STS, DoD |
| 3 | #6 | #12, #16 | A | B, approved on #16 | Monorepo, Compose, migration 001, seed, Jest |
| 3 follow-up | #6 | #18 | B | A, merged | Scaffold fixes used by F-01 |
| 4 | #7 | #17 | B | A, comment then merge | F-01 auth, full stack |
| 5 | #9 | #19 | A | B, approved | F-02 join queue and my ticket, TDD AC-11 |
| 6 | #10 | #20 | B | A, review comment then merge | F-03 service desk, TDD AC-26 |
| 7 | #11 | this PR, then the release PR | A | B | Evidence docs, then `main` and tag `v0.1.0-sprint1` |

Pair work was the review itself. Each PR has one author. Nobody approved their own PR.

TDD logs committed inside the feature PRs, not in this docs PR:

| Rule | Red | Green |
|---|---|---|
| AC-11 / TEST-11 | `docs/sprints/sprint-1/evidence/TEST-11-red.txt` in PR #19 | `TEST-11-green.txt` in PR #19 |
| AC-26 / TEST-26 | `docs/sprints/sprint-1/evidence/TEST-26-red.txt` in PR #20 | `TEST-26-green.txt` in PR #20 |

# Contributions (Lab 5: Cloud Deployment and CI/CD)

Same students. Issue numbers marked `#?` are filled in when the PR is opened. Cloud setup done in the Console has an Issue but no PR (handout section 9).

| Plan | GitHub issue | PR | Author | Reviewer | What |
|---|---|---|---|---|---|
| L5-1 | #? | none (Console, closed with screenshots) | B (GCP owner: budget, IAM, WIF) and A (Editor: APIs, Artifact Registry, secrets, Supabase) | each other | GCP project `cpe334-bankqueue`, budget, service accounts, Secret Manager, WIF, GitHub environment `demo`, Supabase |
| L5-2 | #24 | #27 | B | A, merged | Env config, `/api/ready`, Dockerfiles, compose `app` profile, CI `test-and-docker`, `deployment.md` v1 |
| L5-3 | #? | #28 | A | B, merged | `deploy/*.sh`, smoke test, first deploy, `deploy.yml`, ruleset; B (owner) made both Cloud Run services public |
| L5-4 | #? | this PR, then the release PR | B | A | `/api/version`, version footer, smoke test checks the deployed commit, release procedure, then `main` and tag `v0.2.0-lab5` |

Both students deployed: A ran the first deploy from Cloud Shell (L5-3); B owns the GCP project and runs the first pipeline release (L5-4).

# Contributions (Lab 6 fixes, Lab 7, Sprint 2, Sprint 3 and the final release)

Added 10 Dec 2026 (#60). Same students: A = SinghLemonH (Wichitchai Suwanno), B = WATHITx (Wathit Tritsananawakit). "Author" is the author of the commits on the branch (from `git log`); "Merged by" is the student who pressed Merge on GitHub, after the review recorded on the PR. Every PR was merged with a merge commit (D-23). Every feature and docs PR in this table was merged by the other student.

| Work | Issue | PR | Author | Merged by | What |
|---|---|---|---|---|---|
| Lab 6 fixes | #39, #40 | #41 | B | A | Mobile layout fixes found by the partner team's UAT, with a regression E2E |
| Lab 7 CR-01 | – | #43 | B | A | BR-02 v2: one active ticket per customer per day across queues (TDD TEST-12 v2) |
| Lab 5/6/7 releases | – | #36, #42, #44 | B | A / B | `Lab5-staging` → `main`, tags `v0.2.0-lab5`, `v0.3.0-lab7` |
| Sprint 2 and 3 contracts | – | #51 | B | A | Contracts F-04..F-11, Sprint 2 and Sprint 3 STS |
| F-07 counters + F-06 board | – | #52 | A | B | Migration 002, counters, `/board`, TDD TEST-43 |
| F-04 cancel, F-05 no-show, F-08 open/close and end-of-day | – | #53 | B | A | Lifecycle endpoints and UI, TDD TEST-38 |
| Sprint 2 release | – | #54, #55 | B (version label); A + B (content) | A | `v0.4.0-sprint2` |
| F-09 priority lane | – | #56 | A | B | Priority lane, ordering policy, badge, TDD TEST-57 |
| Deliverable 2 baseline | – | #57 | B | A | SRS 1.2, features 1.1, SDS 1.2, traceability 2.0, remaining work, rc1 label |
| rc1 release | – | #58 | A + B | A | `v0.5.0-rc1` |
| F-10 service summary (S3-3) | #59 | #63 | A | B | API, `/operator/summary`, TEST-61..TEST-64 + UT-09, TDD TEST-61 |
| F-11 hardening, final docs, `1.0.0` label (S3-4) | #60 | PR-2 | B | A | TEST-66 access sweep, TEST-67 latency, TEST-69 checklist, final docs |
| Release `v1.0.0` (S3-5) | #61 | release PR | A | – | Final regression, tag, deploy (recorded in the final PDF) |
| Final checks, UAT, video, PDF (S3-6) | #62 | none | A + B | – | Deployed checks, independent UAT, video, PDF (recorded in the final PDF) |

Planning for the final delivery (team spec, the four Issues #59..#62, milestone "Final release v1.0.0 (13 Dec)") was written by B and shared with A on 10 Dec.
