# Capacity, project staffing, CV import implementation plan
Approved scope: all four items from user's request on 2026-12-01.
1. Add task startDate/remainingHours; preserve existing dueDate/estimatedHours. Mon–Fri working calendar, weekly capacity / 5, remaining work spread evenly over remaining scheduled working days. Overdue work carries to next working day. Missing dates/effort = unknown, not free. Forecasts are estimates; no holiday/leave calendar.
2. Project member suggestions aggregate only current confirmed task skills; candidates active users not already members. Rank skill + capacity; show aggregate cross-project hours without leaking other project/task names. No requirements => explicit unavailable; manual add remains.
3. CV PDF/DOCX/text extraction, bounded input and processing, no file persistence; manager reviews skill proposals for new invitations. Existing-user skills remain read-only. Scanned PDFs require pasted text; no OCR.
4. Task recommendation uses actual requested dates when available. On assignment/date changes warn if overbooked; explicit acknowledgement for known overload. Dashboard surfaces overload, missing schedule, overdue and unassigned tasks.
5. Tests: pure calendar edge cases, SQL integration scopes/concurrency, file extraction limits, mocked AI errors, frontend review/confirmation paths and builds.
Keep existing user changes, no commits/deployment, additive local migrations after disposable DB verification.
## Implementation record (2026-12-02)
- Implemented task start date/remaining hours and weekday cross-project forecast, per-day overload checks, explicit override, member suggestions, dashboard capacity and timeline start-date use.
- Added CV PDF/DOCX/TXT upload to profile and new-member invitation with review before apply; existing member profiles remain read-only.
- Ruling: preserve user working repositories and existing edits; no branch reset, commits or deployment. New migration is additive and tested on a disposable database.
- Ruling: no holiday/leave calendar or OCR; unknown schedules stay unknown. Workload is an estimate. No embedding/vector database needed.
- Verified FE and Nest builds, scoped FE lint, 17 backend tests including disposable PostgreSQL migration/permissions/date conversion/exclusions/overload and concurrent-snapshot regression; 28 agent tests; browser tests for skills, recommendations, profile/invitations and capacity/staffing at desktop/mobile widths.
- Concurrency regression was observed failing before the shared user-row version write and passing afterward.
- Live synthetic AI extraction returns HTTP 429 with current provider configuration. No successful live model call claimed. Review provider quota/rate limits before acceptance testing AI generation/extraction.
- PDF parsing is isolated with a 12-second timeout, 5 MB input, 30 pages and 12,000 text characters; scans require text/OCR outside this feature. Production worker memory limits remain a deployment concern.
- Restart backend and agent after installing requirements/applying migration so running processes load the new endpoints.
- Local database migration AddTaskCapacity1796090000000 applied successfully in a transaction on 2026-12-02. Agent parser dependencies installed in the local virtual environment.
