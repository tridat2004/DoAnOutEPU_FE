# Assignee Recommendation Across Three Repositories — Implementation Plan

> For agentic workers: use superpowers:executing-plans to implement this plan task by task. Checkboxes identify work that has NOT been implemented.

**Goal:** Complete a reliable, explainable recommendation-to-assignment flow using the existing FE, NestJS and FastAPI implementations.
**Architecture:** FE calls only NestJS. NestJS owns permissions, eligible candidates, authoritative task/workload data, recommendation snapshots and assignments. FastAPI ranks supplied candidates; it never assigns tasks or accesses the application database directly.
**Tech stack:** React / TanStack Query / Axios; NestJS / TypeORM / PostgreSQL; FastAPI / Pydantic / Python.
**Spec:** User request on 2026-11-22: inspect all three repositories and plan the missing assignee recommendation work. This document's scope and acceptance criteria are the proposed implementation specification, not approval to implement it.

## Scope and constraints

- Repository roots: `D:/DATN/jira-v2-fe`, `D:/DATN/task-core-nestjs`, `D:/DATN/ai-assignment-agent-fastapi`.
- Preserve existing uncommitted FE changes. Backend and agent working trees were clean during inspection.
- Source inspection only: no live recommendation, database mutation, model call, or end-to-end service verification was performed.
- Assignee recommendation already exists in all three repositories. Extend it; do not replace working services or introduce a second competing API.
- Project-description generation is a separate feature and is outside this plan.
- UI copy remains English. Candidate names and user-authored content remain unchanged.
- Recommendations are advice; assignment requires an explicit user action.
- Scores use 0..1 in API/storage and percentages only for display. A match score is not a probability of successful completion.
- Do not recreate dependency/build caches under the sandbox account in these moved repositories; previous Vite cache ownership caused EPERM for the Windows user.

## Verified current implementation

| Repository | Existing implementation | Main gaps |
|---|---|---|
| FE | `src/features/ai/api/ai.api.ts` calls POST `/projects/:projectId/tasks/:taskId/ai/recommend`; `components/assignee-suggestions.tsx` displays candidates and PATCHes the task to assign. | Recommendation entry uses `task.assign`; assignment additionally depends on `task.update`. Skills and workload need separate requests. Results are component-local, not loaded from saved recommendations. |
| NestJS | `src/modules/ai-assignment/ai-recommendation.controller.ts` exposes recommend with `task.assign`. Module registered in AppModule. Service loads project members, skills and project-local open-task counts, calls `${AI_AGENT_BASE_URL}/api/v1/recommend` with 15s timeout and saves a log. Global prefix is `/api/v1`. | No explicit inactive-user/role eligibility filtering in candidate query. Upstream validation only checks the recommended ID before membership lookup; candidate list and scores are not fully validated. Logs persist only the winner and lose score precision (`decimal(5,2)`). |
| FastAPI | `app/main.py` registers `app/api/routes/recommend.py`; POST `/api/v1/recommend` calls `app/services/scoring.py`. | Deterministic keyword heuristic, not semantic/LLM matching. 65% skills + 30% workload + 5% current-assignee continuity. No similar-task history input. Generic positive explanations even for weak matches. `topCandidates` uses unstructured dictionaries. Empty candidates raise ValueError. |

NestJS already contains `getLatesRecommendation`, `getRecommendationLogs`, and `applyLatestRecommendation` service methods, but no corresponding recommendation controller routes were found. The apply method chooses only the latest winner, which cannot faithfully apply a different candidate selected from the FE top three.

Current skills matching averages matching skills, and even unrelated skills receive half their average proficiency. Workload is capped at 10 open tasks and is counted within the current project. These choices can produce misleading rankings. Existing Python tests cover AI caching, not recommendation scoring. NestJS package.json has no test script; do not assume `npm test` exists.

## Recommended approach

Finish the existing flow and make ranking explainable first. Then add an optional semantic/LLM-assisted interpretation layer if the product needs it. A new LLM integration alone would not fix candidate eligibility, inaccurate workload, assignment permissions or missing persistence.

Proposed defaults for implementation review: eligible candidates must be active project members with effective permission to work on tasks; viewers are excluded. Use all active, accessible work assigned to those users for workload, aggregated without exposing other-project task text. Similar-task history is restricted to the current project in the first version. Keep a deterministic fallback for model outages. These defaults are proposals, not established product decisions.

## Review focus

- No candidates, missing skills, weak matches and tied scores must produce honest, deterministic results.
- Inactive users, users removed after scoring and users outside the project must never be assigned.
- Invalid/out-of-range scores, duplicate/unknown candidate IDs and upstream timeouts must not poison saved recommendations.
- A custom role with `task.assign` but without `task.update` must be able to use the dedicated assignment flow, without gaining general task-edit rights.
- Repeated assignment requests and stale snapshots must not overwrite newer choices or duplicate history/notifications.

## Task 1 — Establish the shared contract and regression tests

**Files:** agent `app/schemas/assignment.py`, new `tests/test_recommendation_contract.py`; Nest `src/modules/ai-assignment/types/recommendation.types.ts`, new recommendation DTOs/tests and `package.json`; FE `src/features/ai/api/ai.api.ts`.

**Interfaces:** keep current POST recommend route. Define a typed candidate with userId, fullName, role, skills, workload, finalScore, reasonText, scoreBreakdown and missingEvidence. Nest response additionally includes recommendationId, generatedAt, algorithmVersion and taskUpdatedAt. Keep `logId` as a temporary alias if consumers require it.

- [ ] Add a minimal Nest test runner/configuration and focused contract tests; choose the runner before writing its run commands. Existing `@nestjs/testing` is available, but no Jest/Vitest runner is configured.
- [ ] Write failing tests for valid response, bounded finite scores, unique eligible IDs, empty candidates, negative workload and malformed upstream responses.
- [ ] Type all agent candidate responses in Pydantic and validate at the Nest service boundary; do not rely on TypeScript interfaces for runtime validation.
- [ ] Specify no-candidate and upstream-timeout responses in the existing application error envelope. Do not silently turn an upstream failure into successful empty recommendations.
- [ ] Run `python -m unittest discover -s tests -p "test_recommendation*.py"` in the agent repo, the new focused Nest contract suite, and FE type checking. Commit only this task's files after review.

## Task 2 — Build eligible candidate context in NestJS

**Files:** `src/modules/ai-assignment/ai-assignment.service.ts`; new `recommendation-context.service.ts` and focused tests; `ai-assignment.module.ts`; existing user, project-member and task entities are inputs.

**Produces:** a single `buildContext(projectId, taskId, actor)` result containing task metadata, eligible candidates, skills, workload and bounded completed-task examples.

- [ ] Write failing tests for suspended users, viewer roles, removed members, cross-project task IDs and missing task metadata.
- [ ] Reuse existing RBAC policy to filter eligibility; do not hardcode only role labels if custom roles are supported.
- [ ] Define workload scope explicitly; exclude deleted/completed tasks and prevent unauthorized disclosure of other-project task details.
- [ ] Add limited relevant completed-task examples when history-based matching is enabled; do not mistake current-assignee continuity for historical experience.
- [ ] Include role, skills and workload in the recommendation response, removing the FE need to call arbitrary user-skill/dashboard endpoints for each candidate.
- [ ] Verify data/permission cases and query counts; commit focused changes.

## Task 3 — Improve and evaluate ranking in FastAPI

**Files:** `app/services/scoring.py`, new `app/services/skill_matching.py` if extraction warrants separation, `app/schemas/assignment.py`, `app/api/routes/recommend.py`, new `tests/test_recommendation_scoring.py` and evaluation fixtures.

**Produces:** stable top-three candidates, component scores, evidence-based reasons and algorithm version; no assignment side effects.

- [ ] Add fixtures for skill synonyms, multi-word skills, Vietnamese/English task descriptions, missing skills, overload, ties, relevant completed tasks and unrelated high-proficiency skills.
- [ ] Replace substring-only matching with normalized skill matching and coverage. Stop giving unrelated high-proficiency skills a misleading match bonus.
- [ ] Make history scoring depend on real supplied examples. If history is unavailable, state missing evidence and use a documented fallback weighting; do not invent experience.
- [ ] Generate reasons from score components and evidence, including workload penalties and weak-match caveats. Use English reasons for the current UI.
- [ ] Separate optional semantic/LLM enrichment behind an adapter. Validate structured model output; constrain user IDs and scores; treat task text as data; provide deterministic fallback. Do not add this dependency until evaluation demonstrates a need.
- [ ] Run the focused tests plus existing `python -m unittest discover -s tests`; evaluate top-1/top-3 ranking on labeled fixtures before choosing final weights. Commit changes with the evaluated algorithm version.

## Task 4 — Persist recommendations and apply the selected candidate safely

**Files:** `ai-recommendation.controller.ts`, `ai-assignment.service.ts`, `entities/ai-assignment-log.entity.ts`, DTOs, a new TypeORM migration following repository timestamp conventions, focused service/controller tests.

**Proposed API:** GET `/projects/:projectId/tasks/:taskId/ai/recommendations/latest`; POST `/projects/:projectId/tasks/:taskId/ai/assign` with `{ recommendationId, userId, expectedTaskUpdatedAt }`. Both remain under global `/api/v1`. Finalize naming in Task 1 before implementation.

- [ ] Persist the ranked candidate snapshot, actor, algorithm version and context/task version. Migrate score precision to preserve 0..1 scores with at least four decimal places; keep old records readable.
- [ ] Add failing tests for choosing the second-ranked candidate, invalid snapshot IDs, user removed since scoring, task changed since scoring and a repeated request.
- [ ] Protect assignment using `task.assign`, validate the candidate belongs to the chosen snapshot and is still eligible, and reject stale versions with a conflict that FE can recover from.
- [ ] Refactor/reuse task assignment logic so task update and history are committed together. Reuse the application's notification path with defined retry behavior; avoid duplicate notification/history records for an already-applied request.
- [ ] Expose latest saved results for reload; do not blindly wire the old winner-only `applyLatestRecommendation` to a UI allowing any top candidate.
- [ ] Test migration up/down on a disposable DB and run authorization, transaction and concurrency tests; commit focused files.

## Task 5 — Connect FE to the completed contract

**Files:** `src/features/ai/api/ai.api.ts`, `components/assignee-suggestions.tsx`, `components/assignment-dialog.tsx`, board/task-detail entry points, new browser interaction tests.

- [ ] Add failing browser tests for loading saved results, recalculation, empty/error states, assignment-only roles and stale-result recovery.
- [ ] Read candidate skills/role/workload from the Nest response, remove per-candidate skill requests and dashboard dependency for this panel.
- [ ] Use the dedicated assignment endpoint and `task.assign` permission consistently. Preserve error feedback and invalidate task/board/dashboard caches after success.
- [ ] Label the percentage as match score, render missing evidence honestly, preserve user data on errors and reset state when switching tasks.
- [ ] Run focused browser tests, `npm.cmd run build`, and lint only relevant files without auto-fixing unrelated code. Commit the integration separately from pre-existing FE edits.

## Task 6 — Verify the real three-service flow

- [ ] Check configured FE base URL includes Nest's `/api/v1`, `AI_AGENT_BASE_URL` reaches FastAPI, CORS/cookies match the actual FE origin, migrations are applied, and seeded users have skills/roles.
- [ ] Use disposable project/task/users for live testing: request recommendation, inspect top three, select a non-first candidate, verify DB assignee/history/notification, then reload FE to check persistence.
- [ ] Repeat with agent down, timeout, no eligible members, missing skills, assignment-only role, user removed after scoring and concurrent assignment.
- [ ] Confirm scoring does not call a model when deterministic mode is configured; if semantic mode is enabled, verify its timeout/fallback and record latency/cost separately.
- [ ] Report source-level, mocked-integration and live-service verification separately. Never claim the integration works solely because the UI or build passes.

## Acceptance criteria

A manager can obtain explainable eligible suggestions, choose any displayed candidate, assign exactly once with the correct permission, and reload the saved result. Empty/error/stale cases are recoverable. The scores and reasons reflect actual evidence; backend and agent contract tests and FE browser tests pass. Live verification is recorded independently.

## Implementation update (2026-11-22)

Implementation authorized by the subsequent user message "bat dau". See [implementation record](2026-11-22-assignee-implementation-record.md) for delivered behavior, exact verification, decisions, final review fixes and local startup instructions. The original proposal above is retained as the planning record; no commit/staging steps were performed because the FE working tree contains earlier user changes.
