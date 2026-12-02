# Catalog task skills implementation plan
Approved scope: user's 2026-12-01 request replaces unfinished embedding/RAG with catalog skill extraction and deterministic assignment.
- Task skill API: confirmed catalog IDs and required levels, content hash, revision, stale handling; explicit AI suggestion and manual confirmation.
- Agent: bounded title/description + catalog only, structured output validated against catalog, no employee payload.
- Ranking in Nest SQL: eligible project members only; skill coverage/proficiency 70%, workload 20%, overdue 10%. Zero skill match earns zero total suitability, displayed as insufficient skill evidence. No automatic assignment.
- Persist task requirements and inference suggestions; cache same content/catalog; manual refresh allowed. Optimistic revision and task content checks; changed requirements invalidate recommendation snapshots.
- FE: required skill section in task modal, full task page and assignee dialog, edit/confirm skills, AI proposal, clear empty/error/stale states. Catalog-only picker.
- Remove only unfinished RAG UI/test/source additions from prior attempt.
- Verify migration/authorization/scoring with disposable PostgreSQL, agent mocks, UI browser flows and builds.
Completed: extraction, confirmation/cache, SQL ranking, UI, RAG cleanup, independent review, concurrency regressions and local migration. Live AI returned 429; no successful live inference claimed.
