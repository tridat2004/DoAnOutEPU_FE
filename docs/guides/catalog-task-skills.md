# Catalog-based task skills and assignment

## Usage
Create a task, then open its details (or the Suggest assignees dialog).
In Required skills, choose catalog skills manually or click Suggest skills with AI.
Review the proposed minimum proficiency levels (1–5), then Confirm requirements.
Use Suggest/Recalculate to obtain up to three eligible candidates. Assignment always requires a separate click.
A changed title or description requires another review. Status-only changes do not require another AI extraction.
AI proposals are not confirmed requirements until explicitly saved. Empty confirmed requirements cannot rank candidates.

## Data and scoring
Nest stores task_skills (catalog ID, required level) and task_skill_state (content hash, revision, confirmation and cached proposal).
Only active project members who can update tasks are eligible.
SQL joins user_skills.catalog_id to task_skills.skill_id; aliases are resolved by the existing shared catalog.
For each required skill, proficiency contribution = min(user level score / (required level * 20), 1); missing skills contribute zero.
Skill score is the average across all requirements.
Workload score = max(0, 1 - other open tasks / max(weekly hours / 4, 1)); zero weekly hours yields zero workload.
Overdue score = max(0, 1 - overdue tasks / 5). Due dates use Asia/Ho_Chi_Minh.
Final score = 0.70 * skill + 0.20 * workload + 0.10 * overdue, rounded to 4 places.
No matching skills, or zero declared availability, yields zero total suitability.
Open/overdue counts exclude the task being assigned, done tasks, deleted tasks, and archived/deleted projects.
These weights and task-count capacity are heuristics, not measured probabilities or an accuracy claim.

The agent receives only the task title, the first 12000 characters of description, and catalog IDs/names/aliases.
It does not receive candidate profiles, email addresses, biographies or histories for this feature.
AI uses the existing OpenAI Responses integration. No embeddings, RAG, vector database or additional dependencies.
Proposal cache keys include task content and the catalog. Analyze again explicitly bypasses cache.
AI_TASK_SKILLS_VERSION in Nest (default 1) can be incremented to invalidate proposals after changing the agent prompt/model.
Catalog extraction supports up to 1000 entries and proposes at most 20 skills.
Users can select manually if AI is unavailable.

## API
- GET /api/v1/projects/:projectId/tasks/:taskId/skills
- POST .../skills/suggest: { contentVersion, force?: boolean }
- PUT .../skills: { contentVersion, revision, skills: [{ skillId, level }] }
Read requires task.view, task.update or task.assign; suggestion/confirmation requires task.update.
All routes require an active account and an active nondeleted project/task.
Saved recommendations include requirementsRevision, which is checked independently of task.updatedAt when assigning.
Old recommendations from rules-v2 must be recalculated.

## Deployment
1. Deploy all three repos together.
2. In Nest: npm ci, npm run build, npm run migration:run, restart the existing server.
3. In agent: use the existing requirements.txt and OPENAI_API_KEY / OPENAI_MODEL, restart the existing server.
4. Keep Nest AI_AGENT_BASE_URL pointing to the agent's internal address. Ranking works without an agent once skills are confirmed.
5. Build/deploy the frontend normally. No new service, vector extension or embedding model is required.

The additive migration is 1796086400000-AddTaskSkills. It adds Authentication, Authorization, API design and Database design where absent.
Local database migration was applied on 2026-12-01.
Verification: disposable PostgreSQL lifecycle/ranking/concurrency tests, frontend browser flows and both builds.
Live AI smoke test on synthetic task text returned HTTP 429. Model output tests use mocked responses; manual selection and SQL ranking remain usable.
