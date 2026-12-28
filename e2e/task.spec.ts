import { answer, card, day, EMAIL, expect, newPerson, newProject, test } from './fixtures'

const openTask = async (page: import('@playwright/test').Page, project: Awaited<ReturnType<typeof newProject>>, title: string, who = project.owner) => {
  await who.open(page, project.path('board'))
  await card(page, title).click()
  await expect(page.getByText('Comments and activity')).toBeVisible()
}

test('edit a task: description, person and due date', async ({ page }) => {
  const project = await newProject(['member'])
  const task = await project.newTask()
  await openTask(page, project, task.title)
  await page.getByText('Add a more detailed description...').click()
  await page.locator('textarea').fill('First line')
  await page.getByRole('button', { name: 'Save', exact: true }).first().click()
  await expect(page.getByRole('button', { name: 'First line' })).toBeVisible()
  await page.getByRole('button', { name: 'Assign', exact: true }).click()
  await page.getByPlaceholder('Search members').fill(project.people.member.me.fullName)
  await page.getByRole('button', { name: new RegExp(project.people.member.me.fullName) }).last().click()
  await expect.poll(async () => (await project.task(task.id)).assignee?.id).toBe(project.people.member.me.id)
  const schedule = page.getByLabel('Schedule and capacity')
  await schedule.getByLabel('Due date').fill(day(5))
  await schedule.getByRole('button', { name: 'Save schedule' }).click()
  await expect.poll(async () => (await project.task(task.id)).dueDate?.slice(0, 10)).toBe(day(5))
})

test('a refused change is explained instead of failing silently', async ({ page }) => {
  const project = await newProject(['member'])
  const task = await project.newTask()
  const messages = answer(page)
  await openTask(page, project, task.title)
  await page.route('**/tasks/**', (route) => ['PATCH', 'POST'].includes(route.request().method())
    ? route.fulfill({ status: 400, headers: { 'access-control-allow-origin': 'http://localhost:5173', 'access-control-allow-credentials': 'true' }, json: { status_code: 400, message: 'Refused by the test', error: 'X', data: null } })
    : route.fallback())
  await page.getByRole('button', { name: 'Assign', exact: true }).click()
  await page.getByPlaceholder('Search members').fill(project.people.member.me.fullName)
  await page.getByRole('button', { name: new RegExp(project.people.member.me.fullName) }).last().click()
  await expect.poll(() => messages).toEqual(['Refused by the test'])
  await page.locator('.ProseMirror').first().click()
  await page.keyboard.type('This will not arrive')
  await page.getByRole('button', { name: 'Save', exact: true }).last().click()
  await expect.poll(() => messages.length).toBe(2)
  await expect(page.locator('.ProseMirror').first()).toContainText('This will not arrive') // the text is not lost
  await page.locator('input[type=file]').first().setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('a') })
  await expect.poll(() => messages.length).toBe(3)
})

test('another change to the task does not wipe a description being typed', async ({ page }) => {
  const project = await newProject(['member'])
  const task = await project.newTask({ description: 'Old text' })
  const { fullName, id } = project.people.member.me
  await openTask(page, project, task.title)
  await page.getByRole('button', { name: 'Old text' }).click()
  await page.locator('textarea').fill('My long text')
  await page.getByRole('button', { name: 'Assign', exact: true }).click()
  await page.getByPlaceholder('Search members').fill(fullName)
  await page.getByRole('button', { name: new RegExp(fullName) }).last().click()
  await expect.poll(async () => (await project.task(task.id)).assignee?.id).toBe(id)
  await expect(page.getByPlaceholder('Search members')).toBeHidden()
  await page.waitForTimeout(500) // the task is loaded again after the save
  await expect(page.locator('textarea')).toHaveValue('My long text')
})

test('two people editing one description: the second is warned before replacing the first', async ({ page }) => {
  const project = await newProject(['member'])
  const task = await project.newTask({ description: 'Old text' })
  await openTask(page, project, task.title)
  await page.getByRole('button', { name: 'Old text' }).click()
  await page.locator('textarea').fill('My version')
  await project.people.member.send('patch', `projects/${project.id}/tasks/${task.id}`, { description: 'Their version' })
  const save = page.getByRole('button', { name: 'Save', exact: true }).first()
  await save.click()
  await expect(page.getByRole('alert')).toContainText('Their version')
  await expect(page.locator('textarea')).toHaveValue('My version')
  expect((await project.task(task.id)).description).toBe('Their version')
  await save.click()
  await expect(page.getByRole('button', { name: 'My version' })).toBeVisible()
  expect((await project.task(task.id)).description).toBe('My version')
})

test('files: attach, open, delete', async ({ page }) => {
  const project = await newProject()
  const task = await project.newTask()
  answer(page)
  await openTask(page, project, task.title)
  await page.locator('input[type=file]').first().setInputFiles({ name: 'plan.txt', mimeType: 'text/plain', buffer: Buffer.from('hello file') })
  await expect(page.getByRole('button', { name: 'plan.txt', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Delete plan.txt' }).click()
  await expect(page.getByText('No attachments yet.')).toBeVisible()
})

test('a mention reaches the other person at once and opens the task', async ({ page, browser }) => {
  const project = await newProject()
  const friend = await newPerson('Trần Bình')
  await project.addMember(friend.me.id, 'member')
  const task = await project.newTask()
  const other = await (await browser.newContext()).newPage()
  await friend.open(other, '/hub/workspace-boards')
  await expect(other.getByRole('button', { name: 'Notifications' })).toBeVisible()
  await openTask(page, project, task.title)
  await page.locator('.ProseMirror').first().click()
  await page.keyboard.type('@tran')
  await page.getByText('Trần Bình').last().click()
  await page.keyboard.type('please check')
  await page.getByRole('button', { name: 'Save', exact: true }).last().click()
  await expect(page.locator('.mention', { hasText: 'Trần Bình' }).last()).toBeVisible()
  const bell = other.getByRole('button', { name: 'Notifications' })
  await expect(bell).toContainText(/[1-9]/)
  await bell.click()
  await other.getByRole('button', { name: /mention/i }).first().click()
  await expect(other.getByText('please check').first()).toBeVisible()
  // The task opens on top of its board; closing it leaves the person there.
  await expect(other).toHaveURL(new RegExp(`${project.path('board')}\\?task=${task.id}$`))
  await other.getByRole('button', { name: 'Close task details' }).click()
  await expect(other).toHaveURL(new RegExp(`${project.path('board')}$`))
  await expect(other.getByRole('button', { name: new RegExp(task.title) }).first()).toBeVisible()
  await other.context().close()
})

test('a comment cannot run scripts', async ({ page }) => {
  const project = await newProject()
  const task = await project.newTask({ title: '<img src=x onerror=alert(1)>' })
  await project.owner.send('post', `${project.url}/tasks/${task.id}/comments`, { content: '<p>safe text</p><img src=x onerror="alert(1)"><script>alert(2)</script><a href="javascript:alert(3)">link</a>' })
  const messages = answer(page)
  await openTask(page, project, task.title)
  await expect(page.getByText('safe text')).toBeVisible()
  await expect(page.locator('a[href^="javascript"]')).toHaveCount(0)
  expect(messages).toEqual([])
})

const withReactDeveloper = async () => {
  const project = await newProject(['manager'])
  const dev = await newPerson('React Developer')
  await project.addMember(dev.me.id, 'member')
  const react = (await dev.send('get', 'skills')).find((s: { name: string }) => s.name === 'React')
  const profile = await dev.send('get', 'users/me/profile')
  await dev.send('patch', 'users/me/profile', { fullName: profile.fullName, bio: profile.bio, version: profile.version, availabilityHours: 40, skills: [{ skillId: react.id, level: 4 }] })
  return { project, dev }
}

for (const [title, note] of [['Build the page', 'Ranked by AI.'], ['AI down page', 'Ranked by the scoring rule, not by AI.']]) {
  test(`suggest an assignee: ${note}`, async ({ page }) => {
    const { project, dev } = await withReactDeveloper()
    const task = await project.newTask({ title })
    await project.owner.open(page, project.path('board'))
    await page.getByRole('button', { name: 'Suggest', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Suggest skills with AI' }).click()
    await dialog.getByRole('button', { name: 'Confirm requirements' }).click()
    await expect(dialog.getByText('Requirements confirmed.')).toBeVisible()
    await dialog.getByRole('button', { name: 'Suggest assignees' }).click()
    await expect(dialog.getByText(note)).toBeVisible()
    await dialog.getByRole('button', { name: 'Assign to React Developer' }).click()
    await expect(dialog.getByText('Task assigned successfully.')).toBeVisible()
    expect((await project.task(task.id)).assignee.id).toBe(dev.me.id)
  })
}

test('agent plan: progress, result, apply; overload needs a second yes', async ({ page }) => {
  const { project, dev } = await withReactDeveloper()
  let start = 1
  while (new Date(`${day(start)}T00:00:00Z`).getUTCDay() !== 1) start++
  const week = { startDate: day(start), dueDate: day(start + 4), estimatedHours: 35 }
  const tasks = [await project.newTask(week), await project.newTask(week)]
  await project.owner.open(page, project.path('board'))
  await page.getByRole('button', { name: /Plan with AI/ }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Run agent on 2 tasks' }).click()
  await expect(dialog.getByText('Fake agent plan')).toBeVisible()
  expect((await project.task(tasks[0].id)).assignee).toBeNull()
  await dialog.getByRole('button', { name: 'Apply 2 assignments' }).click()
  await dialog.getByRole('button', { name: 'Assign anyway' }).click()
  await expect(dialog.getByText('Assigned', { exact: true })).toHaveCount(2)
  for (const task of tasks) expect((await project.task(task.id)).assignee.id).toBe(dev.me.id)
})

test('agent plan: a failure is explained and nothing changes', async ({ page }) => {
  const { project } = await withReactDeveloper()
  const task = await project.newTask({ title: 'AI down task' })
  await project.owner.open(page, project.path('board'))
  await page.getByRole('button', { name: /Plan with AI/ }).click()
  await page.getByRole('button', { name: /Run agent on 1 task/ }).click()
  await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible()
  expect((await project.task(task.id)).assignee).toBeNull()
})

test('saving a schedule that overloads someone asks first', async ({ page }) => {
  const { project, dev } = await withReactDeveloper()
  const task = await project.newTask({ assigneeUserId: dev.me.id })
  const messages = answer(page, false, true)
  await project.owner.open(page, project.path(`tasks/${task.id}`))
  const panel = page.getByLabel('Schedule and capacity')
  await panel.getByLabel('Start date').fill(day(1))
  await panel.getByLabel('Due date').fill(day(4))
  await panel.getByLabel('Estimated hours').fill('200')
  await panel.getByRole('button', { name: 'Save schedule' }).click()
  await expect.poll(() => messages.length).toBe(1)
  expect((await project.task(task.id)).estimatedHours).toBeNull()
  await panel.getByRole('button', { name: 'Save schedule' }).click()
  await expect.poll(async () => (await project.task(task.id)).estimatedHours).toBe(200)
})

test('someone outside the project cannot open it', async ({ page }) => {
  const project = await newProject()
  const stranger = await newPerson()
  await stranger.open(page, project.path('board'))
  await expect(page.getByText(/Unable to load|not have (access|permission)|not found/i).first()).toBeVisible()
  expect(EMAIL.owner).not.toBe(stranger.me.email)
})
