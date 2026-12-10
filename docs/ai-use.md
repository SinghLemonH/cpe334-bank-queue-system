# AI use (Sprint 1)

Both students used AI assistants to draft documents, tests and implementation, then reviewed the result before merging. The human author of each PR remains responsible for what was merged.

| Where | Tool recorded | What it helped with |
|---|---|---|
| Parts A-D, Sprint 1 contracts, scaffold, F-01, F-02, F-03 | AI coding assistants in the IDE (Cursor; F-03 commits are also marked Co-Authored-By Claude Opus 5.5) | Drafting contracts, NestJS and Next.js code, Jest and Playwright tests, and review notes |
| This evidence PR (Issue #11) | Cursor agent | README, the evidence script, contribution and limitation notes, and the traceability file list |

The assistants did not replace the red-then-green commits. TEST-11 and TEST-26 were committed failing, with their logs, before the implementation commits. Test output in the GitHub Release is from a local run, not from an assistant's claim that the tests passed.

# AI use (Lab 5)

| Where | Tool recorded | What it helped with | What the students checked |
|---|---|---|---|
| Lab 5 plan and Issues L5-1..L5-4 | Claude Code (desktop) | Reading the handout and starter kit, splitting the work into four Issues | Issue scope against the R-01..R-12 table |
| L5-1 cloud setup | Claude Code (desktop) | Proposed `gcloud` commands for IAM bindings and WIF | The owner read every command before running it in Cloud Shell; no agent ran `gcloud`, changed billing, or saw a password. Secrets were entered with `read -s` |
| L5-2 (#27) | Claude Code (desktop); commits marked Co-Authored-By Claude Opus 5.5 | Env config, `/api/ready`, Dockerfiles, compose profile, CI workflow, `deployment.md` v1 | Local lint, build, 98 Jest tests, and the C-03 fresh-clone Docker run; reviewer re-ran C-03 |
| L5-3 (#28) | AI coding assistant (see PR) | Deploy scripts and `deploy.yml` adapted from the starter kit | First deploy and smoke test against the live URL |
| L5-4 (this PR) | Claude Code (desktop); commits marked Co-Authored-By Claude Opus 5.5 | `/api/version`, footer, smoke test commit check, release procedure | Tests below, then the live `/api/version` after the pipeline deploy |

Rules followed (handout section 9): no secret, password, or connection string was pasted into an agent chat; agents did not change billing, IAM, or databases on their own; when a build failed (a disk-full Docker build that produced an empty `main.js`), the cause was found from the log before anything was changed.

# AI use (Sprint 2, Sprint 3 and the final release)

Added 10 Dec 2026 (#60). Commits made with an assistant carry the trailer `Co-Authored-By: Claude ...`; `git log --grep "Co-Authored-By: Claude"` lists them. Each student declares their own tools in the final PDF (Part B); the table below records what the repository shows.

| Where | Tool recorded | What it helped with | What was checked by a person or a run |
|---|---|---|---|
| WATHITx PRs #41, #43, #51, #53, #54, #57 | Claude Code (desktop); every commit marked Co-Authored-By Claude | Lab 6 fixes, Lab 7 CR-01, contracts and STS, F-04/F-05/F-08, release labels, Deliverable 2 docs | Red-then-green test logs committed before the implementation (TEST-12 v2, TEST-38); CI `test-and-docker` on each PR; review and merge by SinghLemonH |
| SinghLemonH PRs #52, #56, #63 | No assistant trailer in the commits; declared by the author in the final PDF | F-07/F-06, F-09, F-10 | TDD logs TEST-43, TEST-57, TEST-61; CI on each PR; review and merge by WATHITx |
| Final plan, team spec, Issues #59..#62 | Claude Code (desktop) | Reading the final brief, splitting the work into four Issues, the shared team spec, creating the Issues on GitHub through the in-app browser (signed in by the student) | The student read and corrected the spec (review fixes v2.3) before the Issues were created |
| PR-2 (#60): TEST-66, TEST-67, TEST-69, final docs | Claude Code (desktop); commits marked Co-Authored-By Claude | The access sweep table, the latency seed and script, the UI-state capture, the checklist and the doc updates | Local runs: Jest 25 suites / 269 tests passed; latency output saved with the commit SHA; TEST-69 screenshots read one by one; CI on PR-2; review by SinghLemonH |

Rules kept: no password, token or `.env` value was given to an assistant (local test passwords are the synthetic placeholders from `.env.example`); assistants did not change GCP, Supabase or GitHub settings on their own; when the TEST-66 table disagreed with the code (403 `NOT_ENTRY_OWNER` instead of `FORBIDDEN`), the contract was checked first and the test was changed only because the contract agreed with the code.
