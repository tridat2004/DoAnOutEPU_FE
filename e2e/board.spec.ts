import { answer, card, column, day, drag, expect, newProject, test, unique } from './fixtures'

test('add a card, drag it to another column, and it stays there', async ({ page }) => {
  const project = await newProject()
  const [todo, , done] = project.columns
  await project.owner.open(page, project.path('board'))
  const title = unique('Card ')
  await column(page, todo.name).getByRole('button', { name: 'Add task' }).click()
  await page.getByPlaceholder('Enter task title...').fill(title)
  await page.getByPlaceholder('Enter task title...').press('Enter')
  await expect(card(page, title)).toBeVisible()
  const task = (await project.owner.send('get', `${project.url}/board`)).columns[0].tasks[0]
  const target = column(page, done.name)
  await drag(page, task.taskCode, target)
  await expect(card(target, title)).toBeVisible()
  await expect.poll(async () => (await project.task(task.id)).status.id).toBe(done.status.id)
  await page.reload()
  await expect(card(target, title)).toBeVisible()
})

test('a full column refuses a dragged card and says why', async ({ page }) => {
  const project = await newProject()
  const [, doing] = project.columns
  await project.owner.send('patch', `${project.url}/boards/${project.board.id}/columns/${doing.id}`, { wipLimit: 1 })
  await project.newTask({ statusId: doing.status.id })
  const task = await project.newTask()
  await project.owner.open(page, project.path('board'))
  const messages = answer(page)
  await drag(page, task.taskCode, column(page, doing.name))
  await expect.poll(() => messages).toEqual(['This column has reached its WIP limit.'])
  expect((await project.task(task.id)).status.id).not.toBe(doing.status.id)
})

test('another person sees a change without reloading', async ({ page, browser }) => {
  const project = await newProject(['member'])
  const task = await project.newTask()
  const [, doing] = project.columns
  await project.owner.open(page, project.path('board'))
  const other = await (await browser.newContext()).newPage()
  await project.people.member.open(other, project.path('board'))
  await expect(card(other, task.title)).toBeVisible()
  await expect(card(page, task.title)).toBeVisible()
  await page.waitForTimeout(500) // both sockets joined the board
  const target = (p: typeof page) => column(p, doing.name)
  await drag(page, task.taskCode, target(page))
  await expect(card(target(other), task.title)).toBeVisible()
  await other.context().close()
})

test('due labels and filters agree about late, finished and today', async ({ page }) => {
  const project = await newProject()
  const [todo, , done] = project.columns
  const late = await project.newTask({ dueDate: day(-1) })
  const today = await project.newTask({ dueDate: day() })
  const finished = await project.newTask({ dueDate: day(-1), statusId: done.status.id })
  // Renaming and recolouring the last column must not turn its tasks into late ones.
  await project.owner.send('patch', `${project.url}/boards/${project.board.id}/columns/${done.id}`, { name: 'Shipped', color: '#112233' })
  await project.owner.open(page, project.path('board'))
  await expect(column(page, todo.name).getByText('Overdue')).toHaveCount(1)
  await expect(column(page, 'Shipped').getByText('Overdue')).toHaveCount(0)
  await page.getByRole('button', { name: 'Filter' }).click()
  await page.getByLabel('Overdue').check()
  await expect(card(page, late.title)).toBeVisible()
  await expect(card(page, today.title)).toHaveCount(0)
  await expect(card(page, finished.title)).toHaveCount(0)
  await page.getByLabel('Overdue').uncheck()
  await page.getByLabel('Completed', { exact: true }).check()
  await expect(card(page, finished.title)).toBeVisible()
  await expect(card(page, late.title)).toHaveCount(0)
  await page.goto(project.path('summary'))
  const stat = (name: string) => page.locator('p').filter({ hasText: new RegExp(`^${name}$`) }).first().locator('../..')
  await expect(stat('Open')).toContainText('2')
  await expect(stat('Done')).toContainText('1')
  await expect(stat('Overdue')).toContainText('1')
})

test('columns: add, rename, and a column with cards cannot be deleted', async ({ page }) => {
  const project = await newProject()
  const [todo] = project.columns
  await project.newTask()
  await project.owner.open(page, project.path('board'))
  const messages = answer(page, 'Testing', '#ff8800', '2', 'Verify', '#ff8800', '', true, true, true, true)
  await page.getByRole('button', { name: 'Add column' }).click()
  await expect(column(page, 'Testing').getByText('0 / 2')).toBeVisible()
  await page.getByRole('button', { name: 'Actions for Testing' }).click()
  await page.getByRole('menuitem', { name: 'Edit column' }).click()
  await expect(column(page, 'Verify')).toBeVisible()
  await page.getByRole('button', { name: 'Actions for Verify' }).click()
  await page.getByRole('menuitem', { name: 'Delete column' }).click()
  await expect(column(page, 'Verify')).toHaveCount(0)
  const before = messages.length
  await page.getByRole('button', { name: `Actions for ${todo.name}` }).click()
  await page.getByRole('menuitem', { name: 'Delete column' }).click()
  await expect.poll(() => messages.length).toBe(before + 2) // the question, then the refusal
  await expect(column(page, todo.name)).toBeVisible()
})

test('a viewer can look but not change', async ({ page }) => {
  const project = await newProject(['viewer'])
  const task = await project.newTask()
  await project.people.viewer.open(page, project.path('board'))
  await expect(card(page, task.title)).toBeVisible()
  for (const name of ['Add task', 'Add column', 'Plan with AI agent', 'Suggest']) await expect(page.getByRole('button', { name })).toHaveCount(0)
  await card(page, task.title).click()
  await expect(page.getByRole('button', { name: 'Close task details' })).toBeVisible()
  await expect(page.getByText('No description.')).toBeVisible()
  for (const name of ['Dates', 'Members', 'Attach', 'Assign member', 'Save']) await expect(page.getByRole('button', { name, exact: true })).toHaveCount(0)
})

test('list: search while typing, filter, create, delete and restore', async ({ page }) => {
  const project = await newProject()
  const first = await project.newTask({ title: 'Alpha report' })
  await project.newTask({ title: 'Beta page' })
  await project.owner.open(page, project.path('list'))
  await page.getByLabel('Search tasks').fill('alpha')
  await expect(page.getByRole('row')).toHaveCount(2)
  await page.getByLabel('Clear search').click()
  await expect(page.getByRole('row')).toHaveCount(3)
  await page.getByRole('button', { name: 'Create task' }).click()
  await page.getByPlaceholder('Eg: Build login page').fill('Gamma form')
  await page.locator('form').filter({ has: page.getByPlaceholder('Eg: Build login page') }).getByRole('button', { name: 'Create task' }).click()
  await expect(page.getByRole('button', { name: /Gamma form/ })).toBeVisible()
  answer(page)
  await page.getByRole('button', { name: /Alpha report/ }).click()
  await page.getByTitle('Delete task').click()
  await expect(page.getByRole('button', { name: /Alpha report/ })).toHaveCount(0)
  await page.goto(project.path('trash'))
  await page.getByPlaceholder('Search deleted tasks').fill('alpha')
  await page.getByRole('button', { name: 'Restore' }).click()
  await expect(page.getByText('Trash is empty')).toBeVisible()
  expect((await project.task(first.id)).title).toBe('Alpha report')
})

test('timeline shows scheduled tasks and marks finished ones', async ({ page }) => {
  const project = await newProject()
  const done = project.columns[2]
  const open = await project.newTask({ startDate: day(), dueDate: day(3) })
  const finished = await project.newTask({ startDate: day(), dueDate: day(3), statusId: done.status.id })
  await project.owner.send('patch', `${project.url}/boards/${project.board.id}/columns/${done.id}`, { name: 'Shipped' })
  await project.owner.open(page, project.path('timeline'))
  await expect(page.getByText(open.title).first()).toBeVisible()
  await expect(page.getByText(finished.title).first()).toBeVisible()
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(1)
})
