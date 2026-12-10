# TEST-69 / AC-69 — loading, empty and error states (checklist)

**AC-69:** every screen shows loading, empty and error states with friendly EN + TH text (ui-spec 5). Manual test (D-33).
**Result: Incomplete.** 7 cells show the state in English only (the Thai line is missing). No UI fixes are planned (D-33); the gaps are listed in `docs/known-limitations.md`.

| Item | Value |
|---|---|
| Date | 2026-12-10 |
| Branch / commit | `feature/F-11-hardening`, after `11d4afe` (rc1 web code + F-10 page from PR #63; no web code changed in this branch) |
| Environment | local: API `node dist/src/main.js` on 3001, web `next dev` on 3000, Postgres 17 in Docker, seed data |
| Tester | Wathit (WATHITx), screenshots captured with `apps/web/ui-states/ui-states.spec.ts` |
| How each state was forced | the screen's data request was intercepted in the browser: **loading** = request held open; **empty** = `200` with an empty list (`[]`, `{ queues: [] }`, or a summary with all counts 0); **error** = `500 { error: { code: "INTERNAL_ERROR" } }`. `/login` error also uses a real wrong password. |
| Accounts | `customer2` (customer screens), `teller1` (operator screens), no login for `/board` |
| Evidence | `TEST-69/<screen>-<state>.png` and `TEST-69/captured-text.json` (the visible text of every state) |

Rule used: **present** = the state is shown **and** has both an English and a Thai line. **EN only** = shown, but no Thai line → counts as missing. **n/a** = the screen has no data list, so it has no empty state.

| Screen | Loading | Empty | Error |
|---|---|---|---|
| `/login` | **EN only** — "Signing in..." on the button (`login-loading.png`) | n/a — a form, no list to be empty | present — "Invalid username or password." + "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" (`login-error.png`); server error: "Something went wrong. Please try again." + "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง" (`login-error-server.png`) |
| `/queues` | **EN only** — "Loading queues..." (`queues-loading.png`) | **EN only** — "No service queues are available." (`queues-empty.png`) | present — EN + TH + Retry (`queues-error.png`) |
| `/my-ticket` | **EN only** — "Loading..." (`my-ticket-loading.png`) | **EN only** — "You have no ticket today." / "Take a number and we will call you at the counter." + button (`my-ticket-empty.png`) | present — EN + TH + Retry (`my-ticket-error.png`) |
| `/operator` | **EN only** — "Loading..." (`operator-loading.png`) | **EN only** — "No queues are assigned to you." (the "current customer" panel next to it is EN + TH) (`operator-empty.png`) | present — EN + TH + Retry (`operator-error.png`) |
| `/operator/summary` | present — "Loading assigned queues..." + "กำลังโหลดรายการคิวที่ได้รับมอบหมาย..." with spinner (`operator_summary-loading.png`) | present — "No tickets in this range" + "ไม่มีรายการคิวในช่วงวันที่ที่เลือก" (`operator_summary-empty.png`) | present — EN + TH (`operator_summary-error.png`) |
| `/board` | present — "Loading service board…" + "กำลังโหลดจอแสดงคิวบริการ…" (`board-loading.png`) | present — "No service queues available." + "ยังไม่มีรายการคิวเปิดให้บริการ" (`board-empty.png`) | present — EN + TH + "Retry / ลองใหม่" (`board-error.png`) |

**Count:** 17 cells apply (18 minus `/login` empty). 10 present, 7 EN only (missing the Thai line), 0 not shown at all.

## Missing cells (disclosed; also in `docs/known-limitations.md`)

| # | Screen | State | Shown today | Missing |
|---|---|---|---|---|
| UI-01 | `/login` | loading | "Signing in..." | Thai text |
| UI-02 | `/queues` | loading | "Loading queues..." | Thai text |
| UI-03 | `/queues` | empty | "No service queues are available." | Thai text |
| UI-04 | `/my-ticket` | loading | "Loading..." | Thai text |
| UI-05 | `/my-ticket` | empty | "You have no ticket today." | Thai text |
| UI-06 | `/operator` | loading | "Loading..." | Thai text |
| UI-07 | `/operator` | empty | "No queues are assigned to you." | Thai text |

Severity: Low (the state is visible and understandable in English; only the second language is missing). Every error state, which tells the user what went wrong, is bilingual.

## How to re-run

```bash
# dev DB up, migrated and seeded; API on 3001 and web on 3000 (Playwright starts them if not running)
cd apps/web
npx playwright test -c playwright.ui-states.config.ts
```

This capture asserts nothing about the wording; a person reads the screenshots and fills in this table. It is not part of `npm run test:e2e` or CI.
