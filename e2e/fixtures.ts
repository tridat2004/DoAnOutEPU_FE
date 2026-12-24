import { test as base, expect, request, type APIRequestContext, type Locator, type Page } from '@playwright/test'

const API = 'http://127.0.0.1:3100/api/v1/'
const MAILBOX = 'http://127.0.0.1:3199'
export const PASSWORD = 'Seed123!'
export const EMAIL = {
  sysadmin: 'system.admin@example.com',
  owner: 'project.admin@example.com',
  manager: 'manager@example.com',
  member: 'member@example.com',
  viewer: 'viewer@example.com',
}

let counter = 0
export const unique = (prefix: string) => `${prefix}${Date.now().toString(36)}${process.pid.toString(36)}${counter++}`
/** Calendar date in Vietnam, `days` from today. */
export const day = (days = 0) => new Date(Date.now() + 7 * 3600_000 + days * 86400_000).toISOString().slice(0, 10)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any
/** A signed-in person calling the API directly, to prepare data and check what was really saved. */
export class Person {
  me: Json
  private readonly http: APIRequestContext
  private constructor(http: APIRequestContext) { this.http = http }
  static async signIn(email: string, password = PASSWORD) {
    const person = new Person(await request.newContext({ baseURL: API }))
    person.me = await person.send('post', 'auth/login', { email, password })
    return person
  }
  async send(method: 'get' | 'post' | 'put' | 'patch' | 'delete', path: string, data?: unknown): Promise<Json> {
    const response = await this.http[method](path, { data })
    const body = await response.json()
    if (!response.ok()) throw new Error(`${method} ${path}: ${response.status()} ${JSON.stringify(body)}`)
    return body.data
  }
  /** Opens the app in this browser page as this person. */
  async open(page: Page, path: string) {
    const { cookies } = await this.http.storageState()
    await page.context().clearCookies()
    await page.context().addCookies(cookies.map((c) => ({ ...c, domain: 'localhost' })))
    await page.goto(path)
  }
}

export async function newPerson(fullName = unique('Person ')) {
  const admin = await Person.signIn(EMAIL.sysadmin)
  const userName = unique('user')
  const email = `${userName}@example.test`
  await admin.send('post', 'admin/users', { email, userName, fullName, password: PASSWORD })
  return Person.signIn(email)
}

export async function newProject(members: ('manager' | 'member' | 'viewer')[] = []) {
  const owner = await Person.signIn(EMAIL.owner)
  const project = await owner.send('post', 'projects', { name: unique('Project '), projectKey: unique('K').toUpperCase().slice(-10) })
  const roles: Json[] = await owner.send('get', 'roles')
  const url = `projects/${project.id}`
  const addMember = (userId: string, role: string) => owner.send('post', `${url}/members`, { userId, roleId: roles.find((r) => r.code === role).id })
  const people: Record<string, Person> = {}
  for (const name of members) {
    people[name] = await Person.signIn(EMAIL[name])
    await addMember(people[name].me.id, name)
  }
  const { board, columns } = await owner.send('get', `${url}/board`)
  return {
    id: project.id as string, name: project.name as string, url, owner, people, addMember, board, columns,
    path: (tab: string) => `/projects/${project.id}/${tab}`,
    newTask: (fields: Json = {}): Promise<Json> => owner.send('post', `${url}/tasks`, { title: unique('Task '), statusId: columns[0].status.id, ...fields }),
    task: (id: string): Promise<Json> => owner.send('get', `${url}/tasks/${id}`),
  }
}

export async function lastMail(to: string): Promise<string> {
  let text = ''
  await expect.poll(async () => {
    const http = await request.newContext()
    const mails: { to: string; text: string }[] = await (await http.get(MAILBOX)).json()
    text = mails.filter((m) => m.to === to).at(-1)?.text ?? ''
    return text
  }).not.toBe('')
  return text
}

export const column = (page: Page, name: string) => page.locator('section').filter({ has: page.getByRole('heading', { name, exact: true }) })
export const card = (page: Page | Locator, title: string) => page.getByRole('button', { name: title, exact: true })
/** Answers the browser's own confirm/prompt boxes, in order, and records what they said. */
export function answer(page: Page, ...replies: (string | boolean)[]) {
  const messages: string[] = []
  page.on('dialog', (dialog) => {
    messages.push(dialog.message())
    const reply = replies.shift()
    void (reply === false ? dialog.dismiss() : dialog.accept(typeof reply === 'string' ? reply : undefined))
  })
  return messages
}
export async function drag(page: Page, code: string, target: Locator) {
  const from = (await page.getByLabel(`Move ${code}`).boundingBox())!
  const to = (await target.boundingBox())!
  await page.mouse.move(from.x + 10, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(from.x + 30, from.y + 20, { steps: 4 })
  await page.mouse.move(to.x + to.width / 2, to.y + Math.min(to.height / 2, 90), { steps: 12 })
  await page.mouse.up()
}

/** Every test also fails on an uncaught script error, an unhandled rejection or a server error. */
export const test = base.extend<{ problems: string[] }>({
  problems: [async ({ context }, use) => {
    const problems: string[] = []
    context.on('weberror', (error) => problems.push(`script: ${error.error().message}`))
    context.on('response', (response) => { if (response.status() === 500) problems.push(`500: ${response.url()}`) })
    await use(problems)
    expect(problems).toEqual([])
  }, { auto: true }],
})
export { expect }
