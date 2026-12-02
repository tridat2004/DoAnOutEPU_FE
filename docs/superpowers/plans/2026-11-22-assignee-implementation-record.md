# Assignee recommendation implementation record — 2026-11-22

Plan: [2026-11-22-assignee-recommendation.md](2026-11-22-assignee-recommendation.md). User authorized implementation with "bat dau".

## Delivered

- FastAPI: typed, bounded and finite response scores; unique candidates; non-negative workload; top 3 deterministic ranking; normalized English/Vietnamese aliases and whole-phrase skill coverage; actual recent completed-task evidence; honest missing-evidence reasons.
- NestJS: effective permission-based candidate eligibility (active member with `task.update`, or active system admin who is a project member); cross-project aggregate open workload excluding archived/deleted projects and deleted/done tasks; up to 20 completed examples per user from this project. No other-project task descriptions are returned.
- Existing POST recommend now uses the focused RecommendationService. Added GET latest and POST assign under the same `/api/v1/projects/:projectId/tasks/:taskId/ai` prefix. All use `task.assign`. Legacy unexposed service methods are not wired to the new controller.
- Snapshot persists top candidates, actor, algorithm and task timestamp with six-decimal storage. Assignment selects any saved candidate, revalidates current eligibility, locks task/log, checks versions, and atomically saves task/history/notification. Exact retries do not duplicate writes. Socket delivery happens after commit; if it fails, the persisted inbox notification remains available.
- FE reads saved results and candidate context directly; no extra skills/dashboard requests. Dedicated assignment API, consistent permissions, cache invalidation, stale/empty/service errors, and hiding cached results when access is lost. Existing UI work remains intact.

## Decisions / deviations

1. Worked in existing three repositories to retain pre-existing FE edits; no commits or broad staging. Cost: changes remain for review in working trees rather than isolated commits.
2. Used one focused Nest service with context helpers instead of a separate context provider and changes throughout the large legacy AI service. Cost: one service owns both context and lifecycle; old unexposed helpers remain for a later cleanup.
3. Deterministic `rules-v2`, no new LLM dependency. Weights: skill coverage .55, workload .25, similar completed work .15, current-assignee continuity .05. Missing evidence contributes zero; weights are not renormalized. Cost: lower scores with missing records and lexical matching cannot infer arbitrary semantic expertise.
4. Evaluated four labeled synthetic fixtures (top-1/top-3 4/4), plus edge-case regressions. These are regression fixtures, not evidence of production ranking accuracy. Weights remain product heuristics pending a real labeled dataset.
5. Used built-in Node tests and existing Python unittest/Playwright tooling; Windows execution records are kept here instead of POSIX skill helper scripts.
6. After successful disposable migration tests and confirming localhost database with exactly one pending additive migration, applied that migration to the local development database. No project/task/user data was changed in that database.

## Verification

- Agent: `.venv/Scripts/python.exe -m unittest discover -s tests`: **15 passed**. Includes existing cache tests and ranking/HTTP input tests.
- Nest: `npm.cmd run build`: passed. `npm.cmd test` with `RUN_RECOMMENDATION_INTEGRATION=1`: **6 test groups passed** (5 contract tests and one multi-case integration lifecycle).
- Integration creates a fresh uniquely named PostgreSQL database, round-trips the new migration around a legacy log, runs actual Nest controller/validation/error filter HTTP requests and actual FastAPI ranking, and drops only that disposable database. Covers custom role/assignment-only actor, inactive/viewer/removed users, workload/history, non-winner selection, persisted reload, score precision, invalid upstream response, timeout/unavailable service, stale task, no candidates, soft-deleted task, duplicate requests, atomic rollback and concurrent assignment.
- The integration harness supplies an authenticated fixture actor, not login cookies; notification socket delivery is stubbed, but database notification writes and rollback are real. Timeout/unavailable/malformed agent cases use injected failures. It does not claim full production login/socket E2E coverage.
- FE: `node tests/assignee-recommendation.cjs`: passed using a real browser and mocked HTTP. Covers saved result loading, task.assign-only role, dedicated payload, no per-candidate requests, successful assignment, conflict/recalculation, no-candidate guidance, and permission-loss cache hiding.
- Targeted FE ESLint: passed. `npm.cmd run build`: passed with the existing large-bundle warning.
- Build initially failed on old sandbox-owned dist assets. Preserved old output at `node_modules/.ui-tools/dist-permission-backup-20261122` and rebuilt clean `dist` under the Windows user. Normal build command now passes.
- Live development checks: configured FE base URL is `http://localhost:3000/api/v1`; agent URL is `http://127.0.0.1:8001`; running Nest OpenAPI includes all 3 routes; agent health on 8001 is OK. New migration `AddRecommendationSnapshots1795300000000` successfully committed locally. No authenticated operation was performed on existing user projects.

## Final independent review

All three important findings fixed with regression tests observed failing and then passing:
- Cached recommendations visible after permission loss: browser asserts candidate disappears after 403.
- Contradictory score components accepted: validate exact rules-v2 component names and winner/root equality. Test fixtures also changed to deep copies to prevent mutation leaking between cases.
- Empty candidate list reported as stale conflict: stable `AI_NO_CANDIDATES` error and actionable member guidance.

No deferred review findings. No LLM integration or project-draft work added.

## Running locally

Backend migration is already applied to the configured local DB. For another environment, deploy the migration before the new Nest code and inspect `npm.cmd run typeorm -- migration:show` first.

Agent (already started locally on 8001):

```powershell
cd D:\DATN\ai-assignment-agent-fastapi
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```

Re-run integration with agent URL explicitly set (default test URL is port 18080):

```powershell
cd D:\DATN\task-core-nestjs
$env:RUN_RECOMMENDATION_INTEGRATION='1'
$env:TEST_AGENT_URL='http://127.0.0.1:8001'
npm.cmd test
```

The PostgreSQL account needs CREATE DATABASE for the disposable test. Without the integration flag `npm.cmd test` runs contract tests and explicitly skips the integration case. The browser test uses existing Playwright under FE `node_modules/.ui-tools`; set `PLAYWRIGHT_MODULE` to an installed Playwright module path on other machines, start FE on 127.0.0.1:5173, then run `node tests/assignee-recommendation.cjs`. Use the normal app at `http://localhost:5173` for its configured credentialed CORS origin.
