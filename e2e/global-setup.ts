import { fork } from 'node:child_process'
import { resolve } from 'node:path'

/** Starts the API from the sibling backend project; needs PostgreSQL and Redis running, as in development. */
export default async function globalSetup() {
  const backend = process.env.E2E_BACKEND_DIR ?? resolve(import.meta.dirname, '../../task-core-nestjs')
  const api = fork('test/e2e/serve.cjs', { cwd: backend, execArgv: ['--require', 'ts-node/register/transpile-only'] })
  await new Promise<void>((ready, fail) => {
    api.once('message', () => ready())
    api.once('exit', (code) => fail(new Error(`The test API stopped with code ${code}`)))
  })
  return () => new Promise<void>((done) => {
    api.once('exit', () => done())
    api.send('stop')
  })
}
