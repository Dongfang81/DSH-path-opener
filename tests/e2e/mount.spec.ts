import { mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, expect, request, type APIRequestContext } from '@playwright/test'

const BASE_URL = process.env.DSH_E2E_URL
if (!BASE_URL) throw new Error('DSH_E2E_URL is required (run scripts/e2e-mount.sh)')
const WORKSPACE_PATH = process.env.DSH_E2E_WORKSPACE ?? join(tmpdir(), 'dsh-path-opener-e2e')
let api: APIRequestContext

async function seedSession(): Promise<void> {
  mkdirSync(WORKSPACE_PATH, { recursive: true })
  writeFileSync(join(WORKSPACE_PATH, 'README.md'), '# Path opener mount test\n')
  const workspace = await api.post(`${BASE_URL}/api/workspace.create`, { data: {
    type: 'client-request', rpcId: 'path-workspace', method: 'workspace.create', payload: { path: WORKSPACE_PATH },
  } })
  expect(workspace.ok()).toBe(true)
  const body = await workspace.json() as { result: { ok: boolean; value?: { workspace: { workspaceId: string } } } }
  expect(body.result.ok).toBe(true)
  const session = await api.post(`${BASE_URL}/api/session.create`, { data: {
    type: 'client-request', rpcId: 'path-session', method: 'session.create', payload: { workspaceId: body.result.value!.workspace.workspaceId },
  } })
  expect(session.ok()).toBe(true)
}

test.beforeAll(async () => { api = await request.newContext({ baseURL: BASE_URL }); await seedSession() })
test.afterAll(async () => { await api.dispose() })

test('coexists with full Better Sidebar and delegates one inline path', async ({ page }) => {
  const pageErrors: string[] = []
  page.on('pageerror', error => pageErrors.push(String(error)))
  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' })
  await expect(page.locator('#root > *')).not.toHaveCount(0, { timeout: 90_000 })
  await expect(page.locator('[data-dsh-path-opener-ready]')).toBeAttached({ timeout: 90_000 })
  const sidebar = page.locator('[data-dsh-better-sidebar]')
  await expect(sidebar).toBeAttached({ timeout: 90_000 })

  for (let round = 0; round < 8; round++) {
    const button = page.getByRole('button', { name: /^(Continue|Configure later)$/ }).first()
    if (await button.count() === 0) break
    await button.click().catch(() => undefined)
    await page.waitForTimeout(400)
  }

  await page.evaluate(() => {
    const message = document.createElement('div'); message.className = 'markdown-body'
    const node = document.createElement('code'); node.id = 'dsh-path-opener-e2e-candidate'; node.textContent = 'README.md'
    message.appendChild(node); document.body.appendChild(message)
    node.dispatchEvent(new Event('pointerover', { bubbles: true }))
  })
  const code = page.locator('#dsh-path-opener-e2e-candidate')
  await expect(code).toHaveAttribute('tabindex', '0')
  await expect(code).toHaveCSS('cursor', 'pointer')
  await expect(code).toHaveCSS('text-decoration-style', 'dotted')
  await code.click()
  await expect(sidebar.locator('[title="README.md"][draggable="true"]')).toHaveCount(1, { timeout: 30_000 })

  const newTab = sidebar.getByRole('button', { name: 'New tab' }).first()
  await newTab.click()
  await expect(page.getByRole('menuitem', { name: 'Terminal' }).first()).toHaveCount(1)
  await expect(page.getByRole('menuitem', { name: 'Side Chat (beta)' }).first()).toHaveCount(1)
  expect(pageErrors).toEqual([])
})
